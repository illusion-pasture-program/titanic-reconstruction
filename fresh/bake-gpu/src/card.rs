// The graphics card: its tree of triangles, its buffers, and work handed to it
// in small helpings, so that the screen of whoever sits here never stutters.
use std::collections::VecDeque;
use std::time::Instant;
use wgpu::util::DeviceExt;

pub const STEPS: [&str; 10] = ["soft", "aim", "straight", "stands", "finds_sky", "daylight_behind", "sees", "glow", "share", "frosted"];
/// Buffers of the scene, bound at 2 and up in this order (rays.wgsl).
pub const PARTS: usize = 22;
/// How long one helping should take, in seconds (override with BAKE_HELPING, e.g. 0.25 for dedicated builds).
fn helping() -> f32 {
    static V: std::sync::OnceLock<f32> = std::sync::OnceLock::new();
    *V.get_or_init(|| std::env::var("BAKE_HELPING").ok().and_then(|s| s.parse().ok()).unwrap_or(0.15))
}
/// How many helpings are under way at once.
const HANDS: usize = 3;

pub struct Card { device: wgpu::Device, queue: wgpu::Queue, scene: wgpu::BindGroupLayout, job: wgpu::BindGroupLayout, steps: Vec<wgpu::ComputePipeline>, tree: Option<wgpu::Tlas>, held: Vec<wgpu::Blas>, pub name: String, pace: std::cell::RefCell<[f32; STEPS.len()]> }

pub fn bytes<T: Copy>(v: &[T]) -> &[u8] { unsafe { std::slice::from_raw_parts(v.as_ptr() as *const u8, std::mem::size_of_val(v)) } }

impl Card {
    /// None if there is no card that can follow rays.
    pub fn new() -> Option<Card> {
        let began = std::time::Instant::now();
        let mut what = wgpu::InstanceDescriptor::new_without_display_handle(); what.backends = wgpu::Backends::VULKAN;
        what.flags = wgpu::InstanceFlags::empty();
        let instance = wgpu::Instance::new(what);
        let adapter = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions { power_preference: wgpu::PowerPreference::HighPerformance, ..Default::default() })).ok()?;
        let need = wgpu::Features::EXPERIMENTAL_RAY_QUERY; if !adapter.features().contains(need) { return None; }
        let (device, queue) = pollster::block_on(adapter.request_device(&wgpu::DeviceDescriptor {
            label: None, required_features: need, required_limits: adapter.limits(), default_queue: Default::default(),
            experimental_features: unsafe { wgpu::ExperimentalFeatures::enabled() }, memory_hints: wgpu::MemoryHints::MemoryUsage, trace: wgpu::Trace::Off,
        })).ok()?;
        let entry = |binding, ty| wgpu::BindGroupLayoutEntry { binding, visibility: wgpu::ShaderStages::COMPUTE, ty, count: None };
        let buffer = |ty| wgpu::BindingType::Buffer { ty, has_dynamic_offset: false, min_binding_size: None };
        let read = buffer(wgpu::BufferBindingType::Storage { read_only: true });
        let mut list = vec![entry(0, wgpu::BindingType::AccelerationStructure { vertex_return: false }), entry(1, buffer(wgpu::BufferBindingType::Uniform))];
        for i in 0..PARTS { list.push(entry(2 + i as u32, read)); }
        let scene = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: None, entries: &list });
        let job = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor { label: None, entries: &[entry(0, read), entry(1, buffer(wgpu::BufferBindingType::Storage { read_only: false })), entry(2, buffer(wgpu::BufferBindingType::Uniform))] });
        let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor { label: None, bind_group_layouts: &[Some(&scene), Some(&job)], immediate_size: 0 });
        let careful = device.push_error_scope(wgpu::ErrorFilter::Validation);
        // Every loop in rays.wgsl ends by itself and every number in it was made here.
        let module = unsafe { device.create_shader_module_trusted(wgpu::ShaderModuleDescriptor { label: None, source: wgpu::ShaderSource::Wgsl(include_str!("rays.wgsl").into()) }, wgpu::ShaderRuntimeChecks::unchecked()) };
        if pollster::block_on(careful.pop()).is_some() {
            for m in pollster::block_on(module.get_compilation_info()).messages { println!("rays.wgsl:{}: {}", m.location.map(|l| l.line_number).unwrap_or(0), m.message); }
            panic!("rays.wgsl does not compile");
        }
        let tell = std::env::var("BAKE_TELL").is_ok();
        if tell { println!("  {:5.1}s card open, steps read", began.elapsed().as_secs_f32()); }
        // The driver takes a second or two over each step, so all at once.
        let steps = std::thread::scope(|s| {
            let all: Vec<_> = STEPS.iter().map(|&name| { let (device, layout, module) = (&device, &layout, &module); s.spawn(move || {
                let at = std::time::Instant::now();
                let p = device.create_compute_pipeline(&wgpu::ComputePipelineDescriptor { label: Some(name), layout: Some(layout), module, entry_point: Some(name), compilation_options: Default::default(), cache: None });
                if tell { println!("  {name}: made ready in {:.1}s", at.elapsed().as_secs_f32()); } p
            }) }).collect();
            all.into_iter().map(|t| t.join().unwrap()).collect()
        });
        if tell { println!("  {:5.1}s steps ready", began.elapsed().as_secs_f32()); }
        Some(Card { name: adapter.get_info().name, device, queue, scene, job, steps, tree: None, held: vec![], pace: [2e4; STEPS.len()].into() })
    }

    pub fn buffer<T: Copy>(&self, v: &[T]) -> wgpu::Buffer { self.buffer_for(v, wgpu::BufferUsages::STORAGE) }
    fn buffer_for<T: Copy>(&self, v: &[T], usage: wgpu::BufferUsages) -> wgpu::Buffer {
        // An empty buffer cannot be bound.
        let none = [0u8; 64]; let b = bytes(v);
        self.device.create_buffer_init(&wgpu::util::BufferInitDescriptor { label: None, contents: if b.is_empty() { &none } else { b }, usage })
    }

    /// `solid` and `glass`: three numbers of points for each triangle.
    pub fn plant(&mut self, pos: &[[f32; 3]], solid: &[u32], glass: &[u32]) {
        let points = self.buffer_for(pos, wgpu::BufferUsages::BLAS_INPUT); let mut groups = vec![];
        for (list, flags, mask) in [(solid, wgpu::AccelerationStructureGeometryFlags::OPAQUE, 1u8), (glass, wgpu::AccelerationStructureGeometryFlags::NO_DUPLICATE_ANY_HIT_INVOCATION, 2)] {
            if list.is_empty() { continue; }
            let size = wgpu::BlasTriangleGeometrySizeDescriptor { vertex_format: wgpu::VertexFormat::Float32x3, vertex_count: pos.len() as u32, index_format: Some(wgpu::IndexFormat::Uint32), index_count: Some(list.len() as u32), flags };
            let blas = self.device.create_blas(&wgpu::CreateBlasDescriptor { label: None, flags: wgpu::AccelerationStructureFlags::PREFER_FAST_TRACE, update_mode: wgpu::AccelerationStructureUpdateMode::Build }, wgpu::BlasGeometrySizeDescriptors::Triangles { descriptors: vec![size.clone()] });
            groups.push((blas, size, self.buffer_for(list, wgpu::BufferUsages::BLAS_INPUT), mask));
        }
        let mut tree = self.device.create_tlas(&wgpu::CreateTlasDescriptor { label: None, max_instances: 2, flags: wgpu::AccelerationStructureFlags::PREFER_FAST_TRACE, update_mode: wgpu::AccelerationStructureUpdateMode::Build });
        const STILL: [f32; 12] = [1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0];
        for (i, g) in groups.iter().enumerate() { tree[i] = Some(wgpu::TlasInstance::new(&g.0, STILL, 0, g.3, 0, wgpu::AccelerationStructureInstanceFlags::empty())); }
        let mut to = self.device.create_command_encoder(&Default::default());
        let entries: Vec<_> = groups.iter().map(|(blas, size, index, _)| wgpu::BlasBuildEntry { blas, geometry: wgpu::BlasGeometries::TriangleGeometries(vec![wgpu::BlasTriangleGeometry { size, vertex_buffer: &points, first_vertex: 0, vertex_stride: 12, index_buffer: Some(index), first_index: Some(0), transform_buffer: None, transform_buffer_offset: None }]) }).collect();
        to.build_acceleration_structures(entries.iter(), std::iter::once(&tree)); drop(entries);
        self.queue.submit([to.finish()]); self.device.poll(wgpu::PollType::wait_indefinitely()).unwrap();
        self.held = groups.into_iter().map(|g| g.0).collect(); self.tree = Some(tree);
    }

    pub fn bind(&self, set: &[u32], parts: [&wgpu::Buffer; PARTS]) -> wgpu::BindGroup {
        let set = self.buffer_for(set, wgpu::BufferUsages::UNIFORM);
        let mut list = vec![wgpu::BindGroupEntry { binding: 0, resource: self.tree.as_ref().unwrap().as_binding() }, wgpu::BindGroupEntry { binding: 1, resource: set.as_entire_binding() }];
        for (i, b) in parts.iter().enumerate() { list.push(wgpu::BindGroupEntry { binding: 2 + i as u32, resource: b.as_entire_binding() }); }
        self.device.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout: &self.scene, entries: &list })
    }

    /// Does `step` for every item. An item is `each` numbers of `work` and gives
    /// `out` numbers, which go to `take` in order with the number of the first
    /// item. `weight`: about how many rays an item needs.
    pub fn run(&self, step: &str, scene: &wgpu::BindGroup, work: &[u32], each: usize, out: usize, weight: impl Fn(usize) -> f32, mut take: impl FnMut(usize, &[f32])) {
        let n = work.len() / each; if n == 0 { return; }
        let which = STEPS.iter().position(|s| *s == step).unwrap();
        let most = n.min(1 << 20).min((64 << 20) / (out * 4)); let began = Instant::now();
        let make = |size: usize, usage| self.device.create_buffer(&wgpu::BufferDescriptor { label: None, size: size as u64, usage, mapped_at_creation: false });
        use wgpu::BufferUsages as U;
        let hands: Vec<_> = (0..HANDS).map(|_| {
            let (a, b, c, d) = (make(most * each * 4, U::STORAGE | U::COPY_DST), make(most * out * 4, U::STORAGE | U::COPY_SRC), make(16, U::UNIFORM | U::COPY_DST), make(most * out * 4, U::MAP_READ | U::COPY_DST));
            let group = self.device.create_bind_group(&wgpu::BindGroupDescriptor { label: None, layout: &self.job, entries: &[wgpu::BindGroupEntry { binding: 0, resource: a.as_entire_binding() }, wgpu::BindGroupEntry { binding: 1, resource: b.as_entire_binding() }, wgpu::BindGroupEntry { binding: 2, resource: c.as_entire_binding() }] });
            (a, b, c, d, group)
        }).collect();
        // `pace`: weight that fits one helping, learnt as it goes and kept for the next time.
        let mut pace = self.pace.borrow()[which]; let (mut next, mut turn) = (0usize, 0usize); let mut away: VecDeque<(usize, usize, usize, f32, wgpu::SubmissionIndex)> = VecDeque::new(); let mut last = Instant::now();
        while next < n || !away.is_empty() {
            if next < n && away.len() < HANDS {
                let first = next; let mut heavy = 0.0;
                while next < n && next - first < most && (heavy < pace || next == first) { heavy += weight(next); next += 1; }
                let many = next - first; let hand = &hands[turn % HANDS];
                let groups = many.div_ceil(64); let wide = groups.min(65535); let high = groups.div_ceil(wide);
                self.queue.write_buffer(&hand.0, 0, bytes(&work[first * each..next * each]));
                self.queue.write_buffer(&hand.2, 0, bytes(&[many as u32, (wide * 64) as u32, 0, 0]));
                let mut to = self.device.create_command_encoder(&Default::default());
                { let mut pass = to.begin_compute_pass(&Default::default()); pass.set_pipeline(&self.steps[which]); pass.set_bind_group(0, scene, &[]); pass.set_bind_group(1, &hand.4, &[]); pass.dispatch_workgroups(wide as u32, high as u32, 1); }
                to.copy_buffer_to_buffer(&hand.1, 0, &hand.3, 0, (many * out * 4) as u64);
                if away.is_empty() { last = Instant::now(); }
                let index = self.queue.submit([to.finish()]);
                hand.3.map_async(wgpu::MapMode::Read, 0..(many * out * 4) as u64, |r| r.unwrap());
                away.push_back((turn % HANDS, first, many, heavy, index.expect("the card took the work"))); turn += 1;
                continue;
            }
            let (hand, first, many, heavy, index) = away.pop_front().unwrap();
            self.device.poll(wgpu::PollType::Wait { submission_index: Some(index), timeout: Some(std::time::Duration::from_secs(120)) }).unwrap();
            let took = last.elapsed().as_secs_f32().max(1e-4); last = Instant::now();
            // `took` also holds the time another program had the card. Without a floor
            // two bakers made each other's helpings smaller and smaller, down to 64
            // points, and what takes 9 s alone took 425. A million rays are some 10 ms.
            pace = (pace * (heavy / pace * helping() / took).clamp(0.5, 1.6)).clamp(1e6, 1e9);
            { let view = hands[hand].3.get_mapped_range(0..(many * out * 4) as u64).unwrap(); let (_, got, _) = unsafe { view.align_to::<f32>() }; take(first, got); }
            hands[hand].3.unmap();
        }
        self.pace.borrow_mut()[which] = pace;
        if std::env::var("BAKE_TELL").is_ok() { let s = began.elapsed().as_secs_f32(); println!("  {step}: {n} items, {:.1}s, {turn} helpings", s); }
    }
}
