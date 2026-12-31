// Geometry for 云海天枢. Coordinates in this layout start at the SW corner.
// The renderer, simulation and minimap all consume the same top-left world data.
export const SIZE = 4800
const p = (east, north) => ({ x: east, y: SIZE - north })
const rotate = ({ x, y, ...rest }) => ({ ...rest, x: SIZE - x, y: SIZE - y })
const reflect = ({ x, y, ...rest }) => ({ ...rest, x: SIZE - y, y: SIZE - x })
const both = arr => [...arr, ...arr.map(rotate)]
const sectors = arr => both([...arr, ...arr.map(reflect)])

export const bases = both([p(440,440)])
export const fountains = both([p(200,200)])
const side = [
  bases[0], p(435,830), p(420,1240), p(410,1620), p(365,2020),
  p(375,2490), p(420,2840), p(430,3160), p(388,3580), p(380,3790),
  p(404,3960), p(459,4104), p(555,4245), p(696,4341), p(840,4396),
  p(1010,4420)
]
const top = side.concat(side.slice(0,-7).reverse().map(a => rotate(reflect(a))))
const mid = [bases[0], p(950,950), p(1420,1420), p(1890,1890)]
export const lanes = [top, [...mid, p(2400,2400), ...mid.map(rotate).reverse()], top.map(reflect)]
const blue = lanes.flatMap((lane, i) =>
  (i === 1 ? [3,2,1] : [8,5,2]).map((idx, j) =>
    ({...lane[idx], team:0, lane:i, tier:j+1})))
export const towers = [...blue, ...blue.map(t => ({...rotate(t), team:1, lane:2-t.lane}))]

const camp = (type,x,y) => ({type,...p(x,y)})
export const camps = both([
  camp('blue',1050,2610), camp('small',890,1810), camp('small',1650,2380),
  camp('red',2610,1050), camp('small',1810,890), camp('small',2380,1650),
  camp('boss1',1445,3355)
])
camps[camps.length-1].type = 'boss2'

const circles = arr => sectors(arr.map(([x,y,r]) => ({...p(x,y),r})))
// Continuous ridges are chains of intersecting circles, leaving open gates and
// alternate passages from each jungle camp to the lane, river, or next camp.
export const obstacles = circles([
  [720,1350,88],[838,1412,106],[946,1496,86],
  [750,2115,90],[870,2150,112],[980,2228,81],
  [1235,1930,87],[1305,2025,103],
  [1270,2420,72],[1360,2524,92],[1344,2645,70],
  [764,2680,78],[817,2798,115],[968,2874,92],[1088,2877,68],
  [760,3210,88],[760,3360,102],[765,3510,92],[726,3610,64],
  [1670,2740,94],[1780,2790,86],
  [1136,3272,79],[1200,3150,94],[1321,3059,98],[1455,3035,72],
  // Outer gardens, broken up by pockets for flanking
  [108,1060,105],[94,1200,120],[99,1350,92],
  [95,1820,99],[88,1960,116],[110,2104,90],
  [95,2740,94],[120,2870,121],[110,3010,90],
  [105,3480,102],[98,3620,121],[110,3780,105],
  [154,4114,108],[223,4255,122],[310,4390,105]
])
export const bushes = circles([
  [620,1640,97], [664,2330,104], [1490,1930,98], [1533,2100,93],
  [1000,3050,84], [980,3210,86], [1820,2550,117],
  [2000,2690,110], [2100,2790,97], [582,3350,85],
  [692,3830,115], [814,3920,106], [166,1580,110], [180,2460,122],
  [166,3240,106], [190,3960,80]
])
