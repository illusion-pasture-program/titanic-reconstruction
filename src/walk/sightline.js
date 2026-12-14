// Always include the entire occupied room and a bay beyond its openings.
// Retain the moving radius for corridors, adjacent rooms and other decks.
export function inSightRange(eye,x,y,range,room){
  if((x-eye.x)**2+(y+eye.z)**2<=range*range)return true;
  return !!room&&x>=room.a-6&&x<=room.b+6&&y>=room.lo-6&&y<=room.hi+6;
}
