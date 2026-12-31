// How far every lamp sees, in every direction.
//
//   fresh-lamps <folder> <side> [rays per direction]
//
// Reads what the light baker reads (geometry.bin and bake.txt, see read.rs) and
// writes sight.bin: for each lamp a square of side x side bytes, the sphere
// folded flat as an octahedron, 255 = REACH metres or more. fresh/lamps.mjs
// makes the page's table of it. A program of its own, so that the baker stays
// the same and no light that was kept is lost. Leaves with 3 if no card can
// follow rays.
use std::fs;
use std::time::Instant;
use wgpu::util::DeviceExt;

type V = [f32; 3];
const REACH: f32 = 10.0;

// Of the rays through one texel the page wants nearly the farthest: a wall seen
// at a slant lies at many distances within a texel, and must not shade itself.
const SHADER: &str = r#"
enable wgpu_ray_query;
struct Lamp { p: vec3f, radius: f32 }
struct Job { first: u32, count: u32, side: u32, rays: u32, reach: f32 }
@group(0) @binding(0) var tree: acceleration_structure;
@group(0) @binding(1) var<storage, read> lamps: array<Lamp>;
@group(0) @binding(2) var<storage, read_write> done: array<u32>;
@group(0) @binding(3) var<uniform> job: Job;
var<private> luck: u32;
fn rnd() -> f32 { luck = luck * 747796405u + 2891336453u; let w = ((luck >> ((luck >> 28u) + 4u)) ^ luck) * 277803737u; return f32(((w >> 22u) ^ w) >> 8u) / 16777216.0; }
fn unfold(uv: vec2f) -> vec3f {
  let o = uv * 2.0 - 1.0; let z = 1.0 - abs(o.x) - abs(o.y); var q = o;
  if (z < 0.0) { q = (1.0 - abs(o.yx)) * select(vec2f(-1.0), vec2f(1.0), o >= vec2f(0.0)); }
  return normalize(vec3f(q, z));
}
@compute @workgroup_size(64) fn look(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x + id.y * 65536u; let each = job.side * job.side; if (i >= job.count * each) { return; }
  let L = lamps[job.first + i / each]; let t = i % each; let at = vec2f(f32(t % job.side), f32(t / job.side)); luck = (job.first * each + i) * 7919u + 17u;
  var far: array<f32, 64>; let n = min(job.rays, 64u);
  for (var k = 0u; k < n; k++) {
    let d = unfold((at + vec2f(rnd(), rnd())) / f32(job.side)); let o = L.p + (vec3f(rnd(), rnd(), rnd()) - 0.5) * L.radius;
    var q: ray_query; rayQueryInitialize(&q, tree, RayDesc(RAY_FLAG_FORCE_OPAQUE, 1u, 0.0, job.reach, o, d)); while (rayQueryProceed(&q)) {}
    let h = rayQueryGetCommittedIntersection(&q); var v = job.reach; if (h.kind != RAY_QUERY_INTERSECTION_NONE) { v = h.t; }
    var j = k; while (j > 0u && far[j - 1u] > v) { far[j] = far[j - 1u]; j--; } far[j] = v;
  }
  done[i] = u32(round(far[(n - 1u) * 85u / 100u] / job.reach * 255.0));
}
"#;

fn bytes<T: Copy>(v: &[T]) -> &[u8] { unsafe { std::slice::from_raw_parts(v.as_ptr() as *const u8, std::mem::size_of_val(v)) } }
fn sub(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }

/// Points, solid triangles only, and the lamps. Glass lets their light through.
fn read(dir: &str) -> (Vec<V>, Vec<u32>, Vec<[f32; 4]>) {
    let text = fs::read_to_string(format!("{dir}/bake.txt")).unwrap(); let raw = fs::read(format!("{dir}/geometry.bin")).unwrap();
    let (mut nv, mut ni, mut glass, mut lamps) = (0usize, 0usize, vec![], vec![]);
    for line in text.lines() {
        let w: Vec<&str> = line.split_whitespace().collect(); let f = |i: usize| -> f32 { w[i].parse().unwrap() };
        match w.first().copied() {
            Some("count") => { nv = w[1].parse().unwrap(); ni = w[2].parse().unwrap(); }
            // Through frosted glass (the last number) no lamp is seen: the pane itself shines, and that is in the soft light.
            Some("mat") => glass.push(w[7] == "1" && w.get(8) != Some(&"1")),
            Some("lamp") => lamps.push([f(1), f(2), f(3), f(7)]),
            _ => {}
        }
    }
    const STRIDE: usize = 32;
    let word = |o: usize| -> [u8; 4] { raw[o..o + 4].try_into().unwrap() };
    let pos: Vec<V> = (0..nv).map(|i| [0, 4, 8].map(|k| f32::from_le_bytes(word(i * STRIDE + k)))).collect();
    let mut idx = Vec::with_capacity(ni);
    for t in 0..ni / 3 {
        let c = [0, 1, 2].map(|k| u32::from_le_bytes(word(nv * STRIDE + (t * 3 + k) * 4)));
        if glass[(u32::from_le_bytes(word(c[0] as usize * STRIDE + 24)) & 0xffff) as usize] { continue; }
        let (a, b) = (sub(pos[c[1] as usize], pos[c[0] as usize]), sub(pos[c[2] as usize], pos[c[0] as usize]));
        let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        if n[0] * n[0] + n[1] * n[1] + n[2] * n[2] >= 1e-16 { idx.extend(c); }
    }
    (pos, idx, lamps)
}

fn main() {
    let args: Vec<String> = std::env::args().collect(); let dir = &args[1];
    let side: u32 = args[2].parse().unwrap(); let rays: u32 = args.get(3).map(|v| v.parse().unwrap()).unwrap_or(16); let began = Instant::now();
    let (pos, idx, lamps) = read(dir);
    if lamps.is_empty() || idx.is_empty() { fs::write(format!("{dir}/sight.bin"), vec![255u8; lamps.len() * (side * side) as usize]).unwrap(); return; }
    let none = || -> ! { println!("No graphics card here that can follow rays."); std::process::exit(3) };
    let mut what = wgpu::InstanceDescriptor::new_without_display_handle(); what.backends = wgpu::Backends::VULKAN; what.flags = wgpu::InstanceFlags::empty();
    let instance = wgpu::Instance::new(what);
    let Ok(adapter) = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions { power_preference: wgpu::PowerPreference::HighPerformance, ..Default::default() })) else { none() };
    let need = wgpu::Features::EXPERIMENTAL_RAY_QUERY; if !adapter.features().contains(need) { none() }
    let Ok((device, queue)) = pollster::block_on(adapter.request_device(&wgpu::DeviceDescriptor { label: None, required_features: need, required_limits: adapter.limits(), default_queue: Default::default(),
        experimental_features: unsafe { wgpu::ExperimentalFeatures::enabled() }, memory_hints: wgpu::MemoryHints::MemoryUsage, trace: wgpu::Trace::Off })) else { none() };
    use wgpu::BufferUsages as U;
    let filled = |b: &[u8], usage| device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: None, contents: b, usage });

    let (points, index) = (filled(bytes(&pos), U::BLAS_INPUT), filled(bytes(&idx), U::BLAS_INPUT));
    let size = wgpu::BlasTriangleGeometrySizeDescriptor { vertex_format: wgpu::VertexFormat::Float32x3, vertex_count: pos.len() as u32, index_format: Some(wgpu::IndexFormat::Uint32), index_count: Some(idx.len() as u32), flags: wgpu::AccelerationStructureGeometryFlags::OPAQUE };
    let fast = wgpu::AccelerationStructureFlags::PREFER_FAST_TRACE; let build = wgpu::AccelerationStructureUpdateMode::Build;
    let blas = device.create_blas(&wgpu::CreateBlasDescriptor { label: None, flags: fast, update_mode: build }, wgpu::BlasGeometrySizeDescriptors::Triangles { descriptors: vec![size.clone()] });
    let mut tree = device.create_tlas(&wgpu::CreateTlasDescriptor { label: None, max_instances: 1, flags: fast, update_mode: build });
    tree[0] = Some(wgpu::TlasInstance::new(&blas, [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0], 0, 1, 0, wgpu::AccelerationStructureInstanceFlags::empty()));
    let mut to = device.create_command_encoder(&Default::default());
    let entry = wgpu::BlasBuildEntry { blas: &blas, geometry: wgpu::BlasGeometries::TriangleGeometries(vec![wgpu::BlasTriangleGeometry { size: &size, vertex_buffer: &points, first_vertex: 0, vertex_stride: 12, index_buffer: Some(&index), first_index: Some(0), transform_buffer: None, transform_buffer_offset: None }]) };
    to.build_acceleration_structures(std::iter::once(&entry), std::iter::once(&tree));
    queue.submit([to.finish()]); device.poll(wgpu::PollType::wait_indefinitely()).unwrap();

    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor { label: None, source: wgpu::ShaderSource::Wgsl(SHADER.into()) });
    let pipe = device.create_compute_pipeline(&wgpu::ComputePipelineDescriptor { label: None, layout: None, module: &module, entry_point: Some("look"), compilation_options: Default::default(), cache: None });
    // A helping of lamps at a time, so that the screen never stutters.
    let each = (side * side) as usize; let most = (1usize << 18).div_ceil(each).min(lamps.len()); let room = (most * each * 4) as u64;
    let list = filled(bytes(&lamps), U::STORAGE); let make = |size, usage| device.create_buffer(&wgpu::BufferDescriptor { label: None, size, usage, mapped_at_creation: false });
    let (done, back, job) = (make(room, U::STORAGE | U::COPY_SRC), make(room, U::MAP_READ | U::COPY_DST), make(32, U::UNIFORM | U::COPY_DST));
    let group = device.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout: &pipe.get_bind_group_layout(0), entries: &[
        wgpu::BindGroupEntry { binding: 0, resource: tree.as_binding() }, wgpu::BindGroupEntry { binding: 1, resource: list.as_entire_binding() },
        wgpu::BindGroupEntry { binding: 2, resource: done.as_entire_binding() }, wgpu::BindGroupEntry { binding: 3, resource: job.as_entire_binding() }] });
    let mut out = Vec::with_capacity(lamps.len() * each); let mut first = 0;
    while first < lamps.len() {
        let many = most.min(lamps.len() - first); let items = many * each; let size = (items * 4) as u64;
        queue.write_buffer(&job, 0, bytes(&[first as u32, many as u32, side, rays, REACH.to_bits(), 0, 0, 0]));
        let mut to = device.create_command_encoder(&Default::default());
        // Rows of 65,536 places: 1,024 groups of 64.
        { let mut pass = to.begin_compute_pass(&Default::default()); pass.set_pipeline(&pipe); pass.set_bind_group(0, &group, &[]); pass.dispatch_workgroups(1024, items.div_ceil(65536) as u32, 1); }
        to.copy_buffer_to_buffer(&done, 0, &back, 0, size); queue.submit([to.finish()]);
        back.map_async(wgpu::MapMode::Read, 0..size, |r| r.unwrap()); device.poll(wgpu::PollType::wait_indefinitely()).unwrap();
        { let view = back.get_mapped_range(0..size).unwrap(); out.extend(view.chunks_exact(4).map(|b| b[0])); }
        back.unmap(); first += many;
    }
    fs::write(format!("{dir}/sight.bin"), out).unwrap();
    println!("{} lamps looked round among {} triangles in {:.1}s", lamps.len(), idx.len() / 3, began.elapsed().as_secs_f32());
}
