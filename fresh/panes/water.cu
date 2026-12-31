// Moves water through the sliced ship on the graphics card.
//
//   water <folder with cells.bin and run.txt>
//
// Each cell of air holds a depth of water; each link between two cells holds a
// speed. A step does for every link: push by the difference in level, carry of
// momentum from the links before and beside it, drag; then the water that goes
// through is taken from one cell and given to the other. Depths are whole
// numbers of 2^-26 m, so what leaves one cell arrives in the next to the last
// drop and nothing is lost in three million steps.
//
// A cell that is full to its ceiling presses: what more goes in stands in a
// slot so narrow that pressure runs at WAVE m/s. That is far below the speed of
// sound, but fast beside anything the water does, and it lets the same step do
// for brim-full rooms, shafts, and a film on a landing.
//
// The ship leans as she fills. All levels are measured against the sea by
// taking the lean off each height: head = z - sx (x - mid) - sy y.
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cstring>
#include <map>
#include <numeric>
#include <string>
#include <vector>
#include <cuda_runtime.h>

#define OK(x) do { cudaError_t e = (x); if (e != cudaSuccess) { printf("CUDA: %s, line %d\n", cudaGetErrorString(e), __LINE__); exit(1); } } while (0)
constexpr float G = 9.81f, UNIT = 1.0f / 67108864.0f, FILM = 4e-4f;
constexpr int BLOCK = 256, GATE = 0x20000, COAL = 0x2ffff, ANY = 0x3ffff, DOORS = 0x40000, PANE = 0x30000; // PANE + k: pane k (fresh/panes)

struct Ship { // everything a kernel needs
    int n, m, q; float dx, dt, wave, rough, x0, y0, mid;
    float sx, sy, level; // lean, and the sea against amidships
    int *d, *out; float *lo, *hi, *vx, *vy, *fx, *fy; short *ci, *cj;
    int *a, *b, *door, *prev, *next, *left, *right; float *sill, *head, *clear, *u, *deep;
    float *open; int *yielded; float *hold; // doors: how far open, whether one gave way, what it bears
    int *na, *nb; float *nz, *narea, *nburst; int *nopen; double *nflow; // double: millions of small sums, which in a float went 30 m3 astray
    float *came, now; // when water first reached each cell
    float *full; // 1 over the share of a cell that is free of cargo: `d` is water, d * full how deep it stands
    int np, nf; int *pa, *pb, *fa, *fb, *fp; float *pz, *felt, *fz, *farea; // panes: the water on both sides, the foot, the heads over it; and flat glass, column by column
};

__device__ __forceinline__ float lean(const Ship& s, float i, float j) { return s.sx * (s.x0 + (i + .5f) * s.dx - s.mid) + s.sy * (s.y0 + (j + .5f) * s.dx); }
// Level of the water in a cell against the sea. The sea itself has hi < lo.
__device__ __forceinline__ float level(const Ship& s, int c, float& deep) {
    float lo = s.lo[c], H = s.hi[c] - lo; if (H < 0) { deep = 1e3f; return s.level; }
    float d = s.d[c] * UNIT * s.full[c]; deep = d; float z = d <= H ? lo + d : s.hi[c] + (d - H) * s.wave * s.wave / (G * H);
    return z - lean(s, s.ci[c], s.cj[c]);
}

// Speed at each link, and what each cell is asked to give.
__global__ void push(Ship s, const int* blocks, int count) {
    int t = blockIdx.x * blockDim.x + threadIdx.x; if (t >= count * BLOCK) return;
    int l = blocks[t / BLOCK] * BLOCK + t % BLOCK; if (l >= s.m) return;
    int a = s.a[l], b = s.b[l], along = s.door[l] & 1, door = s.door[l] >> 1; float da, db, ha = level(s, a, da), hb = level(s, b, db);
    float u = s.u[l]; if (da <= 0 && db <= 0) { if (u != 0) s.u[l] = 0; return; }
    float sill = s.sill[l] - lean(s, s.ci[a] + (along ? 0 : .5f), s.cj[a] + (along ? .5f : 0));
    bool fromA = ha >= hb; float top = fromA ? ha : hb, give = fromA ? da : db, low = fmaxf(fromA ? hb : ha, sill), over = top - sill;
    float tall = s.head[l] - s.sill[l], wide = s.clear[l], loss = wide < .95f ? 1.2f : 0;
    if (door) { float f = s.open[door];
        if (door >= GATE && door < COAL) tall *= f; // a plate that comes down
        else if (door >= PANE && door < ANY) { wide *= f; loss = 2.6f; } // the joint of a shut window, or its empty frame: .62 of the free speed
        else { if (f < 1 && top - low > s.hold[door]) s.yielded[door] = 1; wide *= fmaxf(f, door == COAL ? .001f : .035f); if (f < 1) loss = 1.5f; } }
    float h = fminf(over, tall); if (h < FILM || give <= 0) { s.u[l] = 0; return; }
    if (tall < .75f * over) loss = fmaxf(loss, 1.5f);
    // Carry of momentum, from upstream along the link and from beside it.
    // Flow times change of speed over the depth between: this form keeps
    // momentum through a surge, where level and speed both jump.
    float carry = 0; int p = s.prev[l], q = s.next[l]; float mean = fmaxf(.5f * (fminf(da, s.hi[a] < s.lo[a] ? h : s.hi[a] - s.lo[a]) + fminf(db, s.hi[b] < s.lo[b] ? h : s.hi[b] - s.lo[b])), .5f * h);
    // Where water is squeezed and speeds up it keeps its energy instead.
    if (p >= 0) { float w = s.u[p], f = .5f * (u * h + w * s.deep[p]); if (f > 0) carry -= (u > w ? fmaxf(f / mean, .5f * (u + w)) : f / mean) * (u - w); }
    if (q >= 0) { float w = s.u[q], f = .5f * (u * h + w * s.deep[q]); if (f < 0) carry += (u < w ? fminf(f / mean, .5f * (u + w)) : f / mean) * (u - w); }
    if (p < 0 && u > 0 || q < 0 && u < 0) carry -= .5f * u * fabsf(u);
    s.deep[l] = h;
    float side = along ? .5f * (s.vx[a] + s.vx[b]) : .5f * (s.vy[a] + s.vy[b]); int r = side > 0 ? s.left[l] : s.right[l];
    if (r >= 0) carry -= fabsf(side) * (u - s.u[r]);
    float push = G * (top - low) * (fromA ? 1.f : -1.f);
    float drag = G * s.rough * s.rough * fabsf(u) / (h * cbrtf(h)) + loss * fabsf(u) / (2 * s.dx);
    u = (u + s.dt / s.dx * (push + carry)) / (1 + s.dt * drag);
    float most = fminf(.45f * s.dx / s.dt, 16.f); 
    // Over a free edge no more can go than its energy lets through.
    if ((fromA ? hb : ha) < sill && h == over) { int c = fromA ? a : b; float v = along ? s.vy[c] : s.vx[c], e = h + v * v / (2 * G); if (give < 1e3f) most = fminf(most, .544f * sqrtf(G * e) * e / h); }
    u = fmaxf(-most, fminf(most, u)); s.u[l] = u;
    // Water only leaves a cell that has it above the sill.
    int from = u > 0 ? a : b; float have = (u > 0 ? ha : hb) - sill; if (have <= 0) return;
    float pass = fminf(have, tall); int k = (int)lrintf(fabsf(u) * pass * wide * s.dt / s.dx / UNIT);
    if (k > 0 && s.hi[from] > s.lo[from]) atomicAdd(&s.out[from], k);
}

__global__ void move(Ship s, const int* blocks, int count) {
    int t = blockIdx.x * blockDim.x + threadIdx.x; if (t >= count * BLOCK) return;
    int l = blocks[t / BLOCK] * BLOCK + t % BLOCK; if (l >= s.m) return;
    float u = s.u[l]; if (u == 0) return;
    int a = s.a[l], b = s.b[l], along = s.door[l] & 1, door = s.door[l] >> 1, from = u > 0 ? a : b, to = u > 0 ? b : a; float deep;
    float sill = s.sill[l] - lean(s, s.ci[a] + (along ? 0 : .5f), s.cj[a] + (along ? .5f : 0)), tall = s.head[l] - s.sill[l], wide = s.clear[l];
    if (door) { float f = s.open[door]; if (door >= GATE && door < COAL) tall *= f; else if (door >= PANE && door < ANY) wide *= f; else wide *= fmaxf(f, door == COAL ? .001f : .035f); }
    // The depths may have changed under our feet by now, so ask the copy.
    float lo = s.lo[from], H = s.hi[from] - lo; bool sea = H < 0; int held = sea ? 0 : s.yielded[DOORS + from]; deep = sea ? 0 : held * UNIT * s.full[from];
    float have = (sea ? s.level : (deep <= H ? lo + deep : s.hi[from] + (deep - H) * s.wave * s.wave / (G * H)) - lean(s, s.ci[from], s.cj[from])) - sill; if (have <= 0) return;
    int k = (int)lrintf(fabsf(u) * fminf(have, tall) * wide * s.dt / s.dx / UNIT); if (k <= 0) return;
    if (!sea) { int o = s.out[from]; if (o > held) k = (int)((double)k * held / o); atomicAdd(&s.d[from], -k); }
    if (s.hi[to] > s.lo[to]) atomicAdd(&s.d[to], k);
    float f = (u > 0 ? .5f : -.5f) * k * UNIT * s.dx / s.dt; // m2/s through the face, half to each cell
    float* v = along ? s.fy : s.fx; atomicAdd(&v[a], f); atomicAdd(&v[b], f);
}

// Copy of the depths for `move`, and the mean speed over each cell.
__global__ void settle(Ship s, const int* blocks, int count) {
    int t = blockIdx.x * blockDim.x + threadIdx.x; if (t >= count * BLOCK) return;
    int c = blocks[t / BLOCK] * BLOCK + t % BLOCK; if (c >= s.n) return;
    int d = s.d[c]; if (d < 0) s.d[c] = d = 0;
    if (d > 134217 && s.came[c] == 0) s.came[c] = s.now + 1e-3f; // 2 mm
    float w = fminf(d * UNIT * s.full[c], s.hi[c] - s.lo[c]); s.yielded[DOORS + c] = d; s.out[c] = 0;
    s.vx[c] = w > FILM ? s.fx[c] / w : 0; s.vy[c] = w > FILM ? s.fy[c] / w : 0; s.fx[c] = s.fy[c] = 0;
}

// Wounds, joints of hatch boards, seeps.
__global__ void seep(Ship s) {
    int i = blockIdx.x * blockDim.x + threadIdx.x; if (i >= s.q) return;
    int a = s.na[i], b = s.nb[i]; float da = 1e3f, db, ha = a < 0 ? s.level : level(s, a, da), hb = level(s, b, db);
    float z = s.nz[i] - lean(s, s.ci[b], s.cj[b]); bool fromA = ha >= hb; float top = fromA ? ha : hb, low = fmaxf(fromA ? hb : ha, z), fall = top - low;
    if (fall <= 1e-4f || (fromA ? da : db) <= 0) return;
    float area = s.narea[i], bear = s.nburst[i];
    if (bear > 0 && !s.nopen[i]) { if (top - z < bear) return; s.nopen[i] = 1; }
    if (bear < -1.5f && !s.yielded[COAL]) return; // gives way with the coal door
    if (bear == -1 && fromA) area *= 1 + 8 * fminf(1.f, fmaxf(0.f, (fall - .35f) / .55f)); // boards lift
    float A = s.dx * s.dx, v = .62f * area * sqrtf(2 * G * fall) * s.dt; int to = fromA ? b : a, from = fromA ? a : b;
    auto soft = [&](int c) { float H = s.hi[c] - s.lo[c]; return s.d[c] * UNIT * s.full[c] > H ? G * H / (s.wave * s.wave) : 1.f; };
    if (to >= 0) v = fminf(v, .2f * fall * A * soft(to)); if (from >= 0) v = fminf(v, .3f * s.d[from] * UNIT * A);
    int k = (int)lrintf(v / A / UNIT); if (k <= 0) return;
    if (from >= 0) atomicAdd(&s.d[from], -k); if (to >= 0) atomicAdd(&s.d[to], k);
    s.nflow[i] += (fromA ? 1. : -1.) * k * UNIT * A;
}

// How high the water stands over the foot of each pane, on either side: 0 where it is dry. In a space that is
// full this is its pressure, not its ceiling.
__global__ void feel(Ship s) {
    int i = blockIdx.x * blockDim.x + threadIdx.x; if (i >= s.np) return;
    for (int k = 0; k < 2; k++) { int c = k ? s.pb[i] : s.pa[i]; float deep, h = level(s, c, deep); s.felt[2 * i + k] = deep > FILM ? fmaxf(0.f, h - s.pz[i] + lean(s, s.ci[c], s.cj[c])) : 0; }
}
// Water that goes through flat glass, up or down: a dome, a skylight.
__global__ void fall(Ship s) {
    int i = blockIdx.x * blockDim.x + threadIdx.x; if (i >= s.nf) return;
    int a = s.fa[i], b = s.fb[i]; float da, db, ha = level(s, a, da), hb = level(s, b, db), z = s.fz[i] - lean(s, s.ci[a], s.cj[a]);
    bool down = da > 0 && ha > hb; float top = down ? ha : hb, low = fmaxf(down ? hb : ha, z), over = top - low; int from = down ? a : b, to = down ? b : a;
    if (over <= 1e-4f || (down ? da : db) <= 0) return;
    float A = s.dx * s.dx, v = .62f * s.farea[i] * s.open[PANE + s.fp[i]] * sqrtf(2 * G * over) * s.dt, H = s.hi[to] - s.lo[to];
    if (H > 0) { float soft = s.d[to] * UNIT * s.full[to] > H ? G * H / (s.wave * s.wave) : 1.f; v = fminf(v, .2f * over * A * soft); } if (s.hi[from] > s.lo[from]) v = fminf(v, .3f * s.d[from] * UNIT * A);
    int k = (int)lrintf(v / A / UNIT); if (s.hi[from] > s.lo[from]) k = min(k, s.d[from]); if (k <= 0) return;
    if (s.hi[from] > s.lo[from]) atomicAdd(&s.d[from], -k); if (H > 0) atomicAdd(&s.d[to], k);
}

// Which runs of links and cells have water in or beside them.
__global__ void wet(Ship s, int* flag, int runs) {
    int l = blockIdx.x * blockDim.x + threadIdx.x; if (l >= s.m) return;
    int a = s.a[l], b = s.b[l]; bool w = s.hi[a] > s.lo[a] && s.d[a] > 0 || s.hi[b] > s.lo[b] && s.d[b] > 0;
    if (!w && (s.hi[a] < s.lo[a] || s.hi[b] < s.lo[b])) { int along = s.door[l] & 1; w = s.level > s.sill[l] - lean(s, s.ci[a] + (along ? 0 : .5f), s.cj[a] + (along ? .5f : 0)) - .05f; }
    if (w) flag[l / BLOCK] = 1;
}

// What the water weighs, for the lean of the ship: volume and moments.
__global__ void weigh(Ship s, const float* roof, const int* nx, double* sum) {
    int c = blockIdx.x * blockDim.x + threadIdx.x; if (c >= s.n || s.hi[c] < s.lo[c] || s.d[c] <= 0) return;
    float top = fminf(s.hi[c], s.lo[c] + s.d[c] * UNIT * s.full[c]), r = roof[s.cj[c] * *nx + s.ci[c]]; top = fminf(top, r); float h = top - s.lo[c]; if (h <= 0) return;
    float A = s.dx * s.dx * h / s.full[c], x = s.x0 + (s.ci[c] + .5f) * s.dx - s.mid, y = s.y0 + (s.cj[c] + .5f) * s.dx; int k = (threadIdx.x & 63) * 4;
    atomicAdd(&sum[k], (double)A); atomicAdd(&sum[k + 1], (double)A * x); atomicAdd(&sum[k + 2], (double)A * y); atomicAdd(&sum[k + 3], (double)A * (s.lo[c] + top) * .5);
}

// A pane while the night goes on. What it bears and how it tires is worked out in fresh/panes/glass.mjs.
struct Glass { float foot, h, leak, frame, opens, area; const float* wear; float life = 0, hard = 1; int state = 0; }; // state: 0 whole, 1 wet and leaking, 2 gone, 3 let down
constexpr float HEAD0 = .02f, HEAD1 = 200;
// Water `out` over the foot on one side and `in` on the other: the even head that strains the glass as much (glass.mjs, `weigh`).
static float bear(float out, float in, float h) {
    if (h <= 0) return std::fabs(out - in); float hi = std::max(out, in), lo = std::min(out, in); if (hi <= 0) return 0;
    auto one = [&](float v) { float s = 0; for (int i = 0; i < 24; i++) { float z = (i + .5f) / 24; s += std::max(0.f, v / h - z) * sinf(3.14159265f * z); } return s / 24 * 1.5707963f * h; };
    float even = one(hi) - one(lo); if (lo > 0) return even; float p = std::min(3.f, std::max(.2f, hi / h)); const float X[] = {.2f, .4f, .7f, 1, 1.5f, 3}, V[] = {2.2f, 1.69f, 1.21f, 1.065f, 1.017f, 1.003f};
    int i = 1; while (i < 5 && X[i] < p) i++; return even * (V[i - 1] + (V[i] - V[i - 1]) * (p - X[i - 1]) / (X[i] - X[i - 1]));
}
static float wearAt(const Glass& g, float q, int n) { float x = logf(std::max(q, 1e-6f) / HEAD0) / logf(HEAD1 / HEAD0) * (n - 1); int i = std::max(0, std::min(n - 2, (int)x)); return g.wear[i] + (g.wear[i + 1] - g.wear[i]) * std::min(x - i, 1.f); }

template <class T> T* up(const std::vector<T>& v) { T* p; OK(cudaMalloc(&p, std::max<size_t>(1, v.size()) * sizeof(T))); if (!v.empty()) OK(cudaMemcpy(p, v.data(), v.size() * sizeof(T), cudaMemcpyHostToDevice)); return p; }
template <class T> T* blank(size_t n) { T* p; OK(cudaMalloc(&p, std::max<size_t>(1, n) * sizeof(T))); OK(cudaMemset(p, 0, std::max<size_t>(1, n) * sizeof(T))); return p; }
template <class T> std::vector<T> down(const T* p, size_t n) { std::vector<T> v(n); OK(cudaMemcpy(v.data(), p, n * sizeof(T), cudaMemcpyDeviceToHost)); return v; }

int main(int argc, char** argv) {
    setvbuf(stdout, nullptr, _IOLBF, 1 << 12);
    std::string dir = argv[1]; std::map<std::string, std::vector<double>> opt; std::vector<std::vector<double>> gates;
    { FILE* f = fopen((dir + "/run.txt").c_str(), "r"); if (!f) { printf("no run.txt\n"); return 1; } char line[512];
      while (fgets(line, 512, f)) { char* w = strtok(line, " \n"); if (!w) continue; std::string k = w; std::vector<double> v; while ((w = strtok(nullptr, " \n"))) v.push_back(atof(w)); if (k == "gate") gates.push_back(v); else opt[k] = v; } fclose(f); }
    auto get = [&](const char* k, double d) { return opt.count(k) ? opt[k][0] : d; };
    std::vector<uint32_t> w; { FILE* f = fopen((dir + "/cells.bin").c_str(), "rb"); if (!f) { printf("no cells.bin\n"); return 1; } _fseeki64(f, 0, SEEK_END); w.resize(_ftelli64(f) / 4); rewind(f); fread(w.data(), 4, w.size(), f); fclose(f); }
    auto F = [](uint32_t v) { float r; memcpy(&r, &v, 4); return r; };
    int n = w[0], m = w[1], nx = w[2], ny = w[3], q = w[7], nz = 340; float dx = F(w[4]), x0 = F(w[5]), y0 = F(w[6]);
    const uint32_t *col = &w[8], *clo = col + n, *chi = clo + n, *csea = chi + n, *la = csea + n, *lb = la + m, *lsill = lb + m, *lhead = lsill + m, *lclear = lhead + m, *ldoor = lclear + m, *nw = ldoor + m, *wshell = nw + 6 * (size_t)q, *wroof = wshell + nx * (size_t)nz;

    // Cells that lie together in the ship lie together in memory.
    std::vector<int> order(n), place(n); std::iota(order.begin(), order.end(), 0); std::vector<uint64_t> key(n);
    for (int c = 0; c < n; c++) { int i = col[c] % nx, j = col[c] / nx; float z = std::min(40.f, std::max(-2.f, F(clo[c]))) + 2; key[c] = (uint64_t)(z / 2.7f) << 40 | (uint64_t)(i / 16) << 28 | (uint64_t)(j / 16) << 16 | (uint64_t)(j % 16) << 8 | (i % 16); }
    std::sort(order.begin(), order.end(), [&](int a, int b) { return key[a] != key[b] ? key[a] < key[b] : a < b; }); for (int k = 0; k < n; k++) place[order[k]] = k;
    std::vector<float> lo(n), hi(n); std::vector<short> ci(n), cj(n); std::vector<int> depth(n, 0); std::vector<float> full(n, 1);
    // Room that cargo takes up (cargo.mjs), if anyone wrote it down: a byte a cell, the free share in 1/250.
    if (FILE* f = fopen((dir + "/cargo.bin").c_str(), "rb")) { std::vector<uint8_t> b(n); size_t got = fread(b.data(), 1, n, f); bool more = fgetc(f) != EOF; fclose(f); if (got != (size_t)n || more) { printf("cargo.bin is of another slicing\n"); return 1; } for (int k = 0; k < n; k++) full[k] = 250.f / std::max<int>(1, b[order[k]]); }
    for (int k = 0; k < n; k++) { int c = order[k]; lo[k] = F(clo[c]); hi[k] = csea[c] ? lo[k] - 1e6f : F(chi[c]); ci[k] = col[c] % nx; cj[k] = col[c] / nx; }
    // Panes (fresh/panes/make.mjs), if the run asks for them: links laid through the glass, holes of the slice that are glazed, flat glass.
    std::vector<uint32_t> pw, La(la, la + m), Lb(lb, lb + m), Ls(lsill, lsill + m), Lh(lhead, lhead + m), Lc(lclear, lclear + m), Ld(ldoor, ldoor + m); std::vector<Glass> panes; int grid = 0; std::vector<int> pa, pb, fa, fb, fp; std::vector<float> pz, fz, farea;
    if (get("panes", 0) > 0) {
        FILE* f = fopen((dir + "/panes.bin").c_str(), "rb"); if (!f) { printf("no panes.bin\n"); return 1; } _fseeki64(f, 0, SEEK_END); pw.resize(_ftelli64(f) / 4); rewind(f); fread(pw.data(), 4, pw.size(), f); fclose(f);
        int np = pw[0], nl = pw[1], nt = pw[2], nf = pw[3]; grid = pw[4]; const uint32_t* o = &pw[6]; if (np >= ANY - PANE) { printf("too many panes\n"); return 1; }
        for (int k = 0; k < np; k++, o += 8 + grid) { if ((int)o[0] >= n || (int)o[1] >= n) { printf("panes.bin is of another slicing\n"); return 1; } pa.push_back(place[o[0]]); pb.push_back(place[o[1]]); Glass g; g.foot = F(o[2]); g.h = F(o[3]); g.leak = F(o[4]); g.frame = F(o[5]); g.opens = F(o[6]); g.area = F(o[7]); g.wear = (const float*)(o + 8); pz.push_back(g.foot);
            g.hard = g.frame; for (int i = 0; i < grid; i++) if (g.wear[i] > -4.094f) { g.hard = std::min(g.hard, HEAD0 * powf(HEAD1 / HEAD0, i / (grid - 1.f))); break; } panes.push_back(g); }
        for (int k = 0; k < nl; k++, o += 7) { La.push_back(o[0]); Lb.push_back(o[1]); Ls.push_back(o[2]); Lh.push_back(o[3]); Lc.push_back(o[4]); Ld.push_back((PANE + o[6]) << 1 | o[5]); if ((int)place[o[0]] < 0) return 1; }
        for (int k = 0; k < nt; k++, o += 2) Ld[o[0]] = (PANE + o[1]) << 1 | (Ld[o[0]] & 1);
        for (int k = 0; k < nf; k++, o += 5) { fa.push_back(place[o[0]]); fb.push_back(place[o[1]]); fz.push_back(F(o[2])); farea.push_back(F(o[3])); fp.push_back(o[4]); }
        m = (int)La.size(); la = La.data(); lb = Lb.data(); lsill = Ls.data(); lhead = Lh.data(); lclear = Lc.data(); ldoor = Ld.data(); printf("%d panes, %d links through them, %d columns of flat glass\n", np, nl + nt, nf);
    }
    std::vector<int> lorder(m); std::iota(lorder.begin(), lorder.end(), 0); std::sort(lorder.begin(), lorder.end(), [&](int p, int r) { int a = std::min(place[la[p]], place[lb[p]]), b = std::min(place[la[r]], place[lb[r]]); return a != b ? a < b : p < r; });
    std::vector<int> a(m), b(m), door(m); std::vector<float> sill(m), head(m), clear(m);
    for (int k = 0; k < m; k++) { int l = lorder[k]; a[k] = place[la[l]]; b[k] = place[lb[l]]; sill[k] = F(lsill[l]); head[k] = F(lhead[l]); clear[k] = F(lclear[l]); door[k] = ldoor[l]; }
    // The widest link of each cell on each of its four sides, for the momentum.
    std::vector<int> best[4]; for (auto& v : best) v.assign(n, -1);
    for (int l = 0; l < m; l++) { int along = door[l] & 1; auto put = [&](int side, int c) { int& t = best[side][c]; if (t < 0 || head[l] - sill[l] > head[t] - sill[t]) t = l; }; put(along * 2, a[l]); put(along * 2 + 1, b[l]); }
    std::vector<int> prev(m), next(m), left(m), right(m);
    for (int l = 0; l < m; l++) { int al = (door[l] & 1) * 2, ac = 2 - al; prev[l] = best[al + 1][a[l]]; next[l] = best[al][b[l]];
        int r = best[ac][a[l]], s = best[ac + 1][a[l]]; right[l] = r < 0 ? -1 : best[al][b[r]]; left[l] = s < 0 ? -1 : best[al][a[s]]; }
    std::vector<int> na(q), nb(q); std::vector<float> nzv(q), narea(q), nburst(q); std::vector<int> nid(q);
    for (int i = 0; i < q; i++) { na[i] = nw[i] == 0xffffffffu ? -1 : place[nw[i]]; nb[i] = place[nw[q + i]]; nzv[i] = F(nw[2 * q + i]); narea[i] = F(nw[3 * q + i]); nburst[i] = F(nw[4 * q + i]); nid[i] = nw[5 * q + i]; }

    // Runs of links, the runs next to each, and the runs of cells they touch.
    int LB = (m + BLOCK - 1) / BLOCK, CB = (n + BLOCK - 1) / BLOCK; std::vector<std::vector<int>> cellsOf(LB), linksOf(CB);
    for (int l = 0; l < m; l++) for (int c : {a[l], b[l]}) { auto& v = cellsOf[l / BLOCK]; int k = c / BLOCK; if (std::find(v.begin(), v.end(), k) == v.end()) { v.push_back(k); linksOf[k].push_back(l / BLOCK); } }

    Ship s{}; s.n = n; s.m = m; s.q = q; s.dx = dx; s.x0 = x0; s.y0 = y0; s.mid = get("mid", 129.54); s.wave = get("wave", 40); s.rough = get("rough", .02);
    s.dt = get("dt", .55 * dx / (1.4142 * s.wave)); s.level = get("level", 10.35);
    if (opt.count("fill")) { auto v = opt["fill"]; for (size_t k = 0; k + 4 < v.size() + 1; k += 5) for (int c = 0; c < n; c++) { double x = x0 + (ci[c] + .5) * dx, y = y0 + (cj[c] + .5) * dx; if (hi[c] > lo[c] && x > v[k] && x < v[k + 1] && y > v[k + 2] && y < v[k + 3] && v[k + 4] > lo[c]) depth[c] = (int)((std::min<double>(v[k + 4], hi[c]) - lo[c]) / UNIT / full[c]); } }
    s.d = up(depth); s.out = blank<int>(n); s.lo = up(lo); s.hi = up(hi); s.vx = blank<float>(n); s.vy = blank<float>(n); s.fx = blank<float>(n); s.fy = blank<float>(n); s.ci = up(ci); s.cj = up(cj);
    s.a = up(a); s.b = up(b); s.door = up(door); s.prev = up(prev); s.next = up(next); s.left = up(left); s.right = up(right); s.sill = up(sill); s.head = up(head); s.clear = up(clear); s.u = blank<float>(m); s.deep = blank<float>(m);
    s.na = up(na); s.nb = up(nb); s.nz = up(nzv); s.narea = up(narea); s.nburst = up(nburst); s.nopen = blank<int>(q); s.nflow = blank<double>(q); s.came = blank<float>(n); s.full = up(full);
    // Doors. Half of those in the accommodation are taken to be left open as
    // people went up, at some time between 20 and 90 minutes; the rest hold
    // until the water stands .6 to 1.4 m higher on one side.
    std::vector<float> open(DOORS, 1), hold(DOORS, 1e9f), when(DOORS, -1); auto hash = [](uint32_t k) { k = (k ^ 61) ^ (k >> 16); k *= 9; k ^= k >> 4; k *= 0x27d4eb2d; k ^= k >> 15; return (k & 0xffffff) / 16777216.f; };
    int leaves = (int)get("leaves", 0); for (int k = 1; k <= leaves; k++) { open[k] = 0; hold[k] = .6f + .8f * hash(k * 7 + 1); when[k] = hash(k) < .5f ? 1200 + 4200 * hash(k * 3 + 5) : 1e9f; }
    open[COAL] = 0; hold[COAL] = get("coal", 3.18); for (size_t k = 0; k < panes.size(); k++) open[PANE + k] = panes[k].leak;
    s.np = (int)panes.size(); s.nf = (int)fa.size(); s.pa = up(pa); s.pb = up(pb); s.pz = up(pz); s.felt = blank<float>(2 * pa.size()); s.fa = up(fa); s.fb = up(fb); s.fp = up(fp); s.fz = up(fz); s.farea = up(farea); double felt = -1; int gone = 0;
    s.open = up(open); s.hold = up(hold); s.yielded = blank<int>(DOORS + (size_t)n); OK(cudaMemcpy(s.yielded + DOORS, s.d, n * sizeof(int), cudaMemcpyDeviceToDevice));

    // The ship as something that floats, in columns of about a metre.
    struct Post { double x, y, lo, hi, a; }; std::vector<Post> posts; bool floats = get("float", 0) > 0; std::vector<float> roof(nx * (size_t)ny, 1e9f);
    if (floats) { for (size_t k = 0; k < roof.size(); k++) roof[k] = F(wroof[k]); int st = std::max(1, (int)std::lround(1 / dx));
        for (int j = 0; j < ny; j += st) for (int i = 0; i < nx; i += st) { int ii = std::min(nx - 1, i + st / 2), jj = std::min(ny - 1, j + st / 2); double y = y0 + (j + st * .5) * dx, x = x0 + (i + st * .5) * dx - s.mid, from = -1; double top = roof[jj * (size_t)nx + ii];
            for (int k = 0; k <= nz; k++) { bool in = k < nz && k * .1 < top && F(wshell[k * (size_t)nx + ii]) > std::fabs(y); if (in && from < 0) from = k * .1; if (!in && from >= 0) { posts.push_back({x, y, from, k < nz && k * .1 >= 21 && top > 24 ? top : k * .1, dx * dx * st * st}); from = -1; if (k * .1 >= 21) break; } } } }
    auto floating = [&](double L, double sx, double sy) { std::vector<double> r(7, 0.); for (auto& p : posts) { double t = std::min(p.hi, L + sx * p.x + sy * p.y); if (t <= p.lo) continue; double v = p.a * (t - p.lo); r[0] += v; r[1] += v * p.x; r[2] += v * p.y; r[3] += v * (t + p.lo) / 2; if (t < p.hi) { r[4] += p.a; r[5] += p.a * p.x * p.x; r[6] += p.a * p.y * p.y; } } return r; };
    auto dry = floating(s.level, 0, 0); double mass = dry[0], kg = floats ? (dry[3] + dry[6]) / mass - get("gm", .85) : 0;
    if (floats) printf("%zu posts, displaces %.0f m3, KG %.2f m\n", posts.size(), mass, kg);
    float* roofD = up(roof); int* nxD = up(std::vector<int>{nx}); double* sumD = blank<double>(256);

    int *flagD = blank<int>(LB), *linkD = blank<int>(LB), *cellD = blank<int>(CB); std::vector<int> flag(LB), links, cells; int nl = 0, nc = 0;
    auto groups = [](int k) { return (k + 255) / 256; };
    auto rouse = [&]() { OK(cudaMemset(flagD, 0, LB * 4)); wet<<<groups(m), 256>>>(s, flagD, LB); OK(cudaMemcpy(flag.data(), flagD, LB * 4, cudaMemcpyDeviceToHost));
        std::vector<char> C(CB, 0), L(LB, 0); for (int k = 0; k < LB; k++) if (flag[k]) for (int c : cellsOf[k]) C[c] = 1; for (int i = 0; i < q; i++) if (na[i] < 0) C[nb[i] / BLOCK] = 1;
        for (int c = 0; c < CB; c++) if (C[c]) for (int l : linksOf[c]) L[l] = 1; links.clear(); cells.clear();
        std::vector<char> D(CB, 0); for (int k = 0; k < LB; k++) if (L[k]) { links.push_back(k); for (int c : cellsOf[k]) D[c] = 1; } for (int c = 0; c < CB; c++) if (D[c] || C[c]) cells.push_back(c); nl = (int)links.size(); nc = (int)cells.size();
        if (nl) OK(cudaMemcpy(linkD, links.data(), nl * 4, cudaMemcpyHostToDevice)); if (nc) OK(cudaMemcpy(cellD, cells.data(), nc * 4, cudaMemcpyHostToDevice)); };

    double end = get("end", 60), every = get("save", 0), say = get("say", 60), t = 0, nextSave = 0, nextSay = 0; long step = 0; auto began = std::chrono::steady_clock::now();
    FILE* out = every > 0 ? fopen((dir + "/frames.bin").c_str(), "wb") : nullptr; FILE* log = fopen((dir + "/log.txt").c_str(), "w");
    std::vector<double> bays = opt.count("bays") ? opt["bays"] : std::vector<double>{};
    auto save = [&](FILE* f) { auto D = down(s.d, n); auto X = down(s.vx, n), Y = down(s.vy, n); std::vector<uint32_t> r(n); // depth in mm (16 bits), speed east and north in 0.06 m/s
        for (int k = 0; k < n; k++) { if (hi[k] < lo[k]) continue; uint32_t mm = std::min(65535L, std::lround(D[k] * UNIT * full[k] * 2000)); int vx = std::max(-127L, std::min(127L, std::lround(X[k] / .06f))), vy = std::max(-127L, std::min(127L, std::lround(Y[k] / .06f))); r[order[k]] = mm | (uint32_t)(vx & 255) << 16 | (uint32_t)(vy & 255) << 24; }
        float h[4] = {(float)t, s.level, s.sx, s.sy}; fwrite(h, 4, 4, f); fwrite(r.data(), 4, n, f); };
    s.sy = get("heel", 0); bool over = false;
    rouse(); double weight[4] = {}; int sync = 8; double budget = get("budget", 1e9);
    while (t < end + 1e-9) {
        if (step % 256 == 0) { // about every second: lean, doors, words
            if (floats) { OK(cudaMemset(sumD, 0, 2048)); weigh<<<groups(n), 256>>>(s, roofD, nxD, sumD); auto v = down(sumD, 256); std::fill(weight, weight + 4, 0); for (int k = 0; k < 256; k++) weight[k % 4] += v[k];
                // Slow against the swing of the ship, as a damped spring would settle.
                double D = 256 * s.dt; auto B = floating(s.level, s.sx, s.sy); double V = mass + weight[0], heave = (V - B[0]) / std::max(.25 * dry[4], B[4]);
                double zz = kg * mass + weight[3] - B[3], px = (dry[1] + weight[1] - B[1] + s.sx * zz) / std::max(.25 * dry[5], B[5]), py = (weight[2] + mass * get("gm", .85) * get("heel", 0) - B[2] + s.sy * zz) / (mass * get("gm", .85));
                s.level += heave * (1 - exp(-D / 2)); s.sx += px * (1 - exp(-D / 3)); s.sy += std::max(-.2, std::min(.2, py)) * (1 - exp(-D / 6));
                double most = get("list", 9); s.sy = std::max(-most, std::min(most, (double)s.sy)); }
            bool turned = false; auto y = down(s.yielded, DOORS); int swung = 0;
            for (size_t k = 0; k < gates.size(); k++) { float f = (float)std::max(0., std::min(1., 1 - (t - gates[k][0]) / gates[k][1])); if (open[GATE + k] != f) { open[GATE + k] = f; turned = true; } }
            for (int k = 1; k <= leaves; k++) if (open[k] < 1 && (y[k] || t > when[k])) { open[k] = 1; turned = true; swung++; fprintf(log, "door %d %.1f %s\n", k, t, y[k] ? "burst" : "left"); }
            if (open[COAL] < 1 && y[COAL]) { open[COAL] = 1; turned = true; fprintf(log, "coal %.1f\n", t); printf("  %.1f min: the coal door of No. 5 gives way\n", t / 60); }
            if (s.np) { feel<<<groups(s.np), 256>>>(s); auto H = down(s.felt, 2 * s.np); double dt = felt < 0 ? 0 : t - felt; felt = t;
                for (int k = 0; k < s.np; k++) { Glass& g = panes[k]; if (g.state > 1) continue; float a = H[2 * k], b = H[2 * k + 1], q = bear(a, b, g.h); float& f = open[PANE + k];
                    if (t > g.opens) { g.state = 3; f = 1; turned = true; fprintf(log, "pane %d %.1f down %.3f %.3f %.3f\n", k, t, a, b, q); continue; }
                    if (q < .01f) continue; if (!g.state) { g.state = 1; fprintf(log, "pane %d %.1f leaks %.3f %.3f %.3f\n", k, t, a, b, q); }
                    g.life += (float)dt * expf(std::min(20.f, wearAt(g, q, grid)));
                    if (g.life >= 1 || q >= g.frame) { g.state = 2; f = 1; turned = true; gone++; fprintf(log, "pane %d %.1f %s %.3f %.3f %.3f\n", k, t, g.life >= 1 ? "breaks" : "gives", a, b, q); continue; }
                    float w = g.leak * (1 + 2 * std::min(1.f, q / g.hard)); if (std::fabs(w - f) > .1f * f) { f = w; turned = true; } } }
            if (turned) OK(cudaMemcpy(s.open, open.data(), DOORS * 4, cudaMemcpyHostToDevice));
            // The columns stand upright in the ship, so a steep ship is beyond them.
            if (std::fabs(s.sx) > get("steep", .3) || std::fabs(s.sy) > .5) { over = true; nextSay = 0; }
            if (t >= nextSay) { nextSay += say; double vol = 0; std::vector<double> bay(bays.size(), 0); int wetc = 0; auto D = down(s.d, n); float fast = 0; for (int k = 0; k < n; k++) if (hi[k] > lo[k] && D[k] > 0) { double v = std::min(D[k] * UNIT * full[k], hi[k] - lo[k]) / full[k] * dx * dx, x = x0 + (ci[k] + .5) * dx; vol += v; wetc++; for (size_t z = 0; z + 1 < bays.size(); z++) if (x > bays[z] && x < bays[z + 1]) bay[z] += v; }
                double all = 0; for (int k = 0; k < n; k++) if (hi[k] > lo[k]) all += D[k] * (double)UNIT * dx * dx; auto U = down(s.u, m); for (float v : U) fast = std::max(fast, std::fabs(v)); auto NF = down(s.nflow, q); double in = 0; for (int i = 0; i < q; i++) if (na[i] < 0) in += NF[i];
                double secs = std::chrono::duration<double>(std::chrono::steady_clock::now() - began).count();
                printf("%6.1f min  %8.1f m3  bow %.2f stern %.2f list %+.2f  wet %d  fastest %.1f  %d runs  %.0fs\n", t / 60, vol, s.level + s.sx * (259 - s.mid), s.level + s.sx * (0 - s.mid), atan(s.sy) * 57.2958, wetc, fast, nl, secs);
                fprintf(log, "at %.1f %.6f %.6f %.7f %.7f %.6f %.6f", t, vol, s.level, s.sx, s.sy, all, in); for (double v : bay) fprintf(log, " %.1f", v); fprintf(log, "\n"); fflush(log);
                if (secs > budget || !std::isfinite(s.level)) { printf("stopped\n"); break; } if (over) { printf("stops at %.1f min, trim %.3f list %.3f\n", t / 60, s.sx, s.sy); if (out) save(out); break; } }
        }
        if (out && t >= nextSave) { save(out); nextSave += t > get("close", 1e9) ? 1 : every; }
        if (step % sync == 0) rouse();
        s.now = (float)t;
        if (nc) settle<<<groups(nc * BLOCK), 256>>>(s, cellD, nc);
        if (nl) { push<<<groups(nl * BLOCK), 256>>>(s, linkD, nl); move<<<groups(nl * BLOCK), 256>>>(s, linkD, nl); }
        if (q) seep<<<groups(q), 256>>>(s);
        if (s.nf) fall<<<groups(s.nf), 256>>>(s);
        t += s.dt; step++;
    }
    { FILE* f = fopen((dir + "/last.bin").c_str(), "wb"); save(f); fclose(f); auto C = down(s.came, n); std::vector<float> r(n); for (int k = 0; k < n; k++) r[order[k]] = C[k]; f = fopen((dir + "/came.bin").c_str(), "wb"); fwrite(r.data(), 4, n, f); fclose(f); } if (out) fclose(out); fclose(log);
    OK(cudaDeviceSynchronize()); printf("%ld steps of %.2f ms, %.0f s\n", step, s.dt * 1000, std::chrono::duration<double>(std::chrono::steady_clock::now() - began).count());
}
