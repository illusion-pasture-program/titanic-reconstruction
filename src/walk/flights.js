// Access inside the casing rests on machinery galleries added only in
// the working assembly. It cannot be replayed on the earlier bare shell.
export function flights(model){
  return model.engineStair?[...model.report.climbs,model.engineStair.climb]:model.report.climbs;
}
