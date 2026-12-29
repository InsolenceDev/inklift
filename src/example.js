// Original sample artwork drawn at recognition resolution, not a prefilled transcript.
export function example() {
  const page = document.createElement('canvas')
  page.width = 880
  page.height = 1030
  const c = page.getContext('2d')
  function rect(x,y,w,h,color) {
    c.fillStyle = color
    c.fillRect(x,y,w,h)
  }
  function shape(points,color) {
    c.fillStyle = color
    c.beginPath()
    for (const [x,y] of points) c.lineTo(x,y)
    c.closePath()
    c.fill()
  }
  const ink = '#123751'
  rect(0,0,880,1030,'#fffdf7')
  rect(0,0,880,282,'#c3eae2')
  c.fillStyle = '#ff8959'
  c.beginPath()
  c.arc(620,155,103,0,Math.PI * 2)
  c.fill()
  shape([[0,112],[120,148],[270,135],[343,183],[439,206],[643,222],[880,149],[880,282],[0,282]],'#659e9f')
  shape([[0,139],[125,177],[253,183],[402,223],[534,238],[880,179],[880,282],[0,282]],'#1c666a')
  rect(0,218,880,64,ink)
  for (let k=0;k<24;k++) rect((k*113)%847,223+(k*13)%50,29+(k*7)%58,5,'#408f92')
  shape([[375,203],[468,178],[468,46]],'#fffdf7')
  shape([[485,73],[485,178],[555,199]],'#fce5b4')
  shape([[354,210],[578,210],[549,239],[389,239]],ink)
  rect(472,39,8,177,ink)
  shape([[479,38],[522,50],[479,60]],'#ff794c')
  function print(text, y, font) {
    c.font = font
    c.fillStyle = ink
    c.fillText(text,68,y)
  }
  print('North Pier',421,'bold 112px Arial, sans-serif')
  print('Harbor sailing club',498,'bold 51px Arial, sans-serif')
  rect(68,550,742,4,'#b7c8c5')
  print('Sunday, June 14',646,'bold 54px Arial, sans-serif')
  print('Meet at the blue gate at 9 am.',728,'49px Arial, sans-serif')
  print('Bring water and a light jacket.',798,'49px Arial, sans-serif')
  print('Life jackets are provided.',868,'49px Arial, sans-serif')
  rect(68,941,742,15,'#c3eae2')
  return page
}
