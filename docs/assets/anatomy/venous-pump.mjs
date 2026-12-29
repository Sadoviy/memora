// Local, one-dimensional conservation of volume in an illustrative valve
// segment. Units in this magnified view are 0.25 mm. Integrals omit the
// common factor pi*R^2. The two check valves alternate without backflow.
export const aValve=-22,bValve=21,half=42,R=8
const unit=x=>Math.max(0,Math.min(1,x))
const ramp=x=>unit(x)**2*(3-2*unit(x))
const gaussian=x=>Math.exp(-x*x)
export const radius=x=>R*(1+.139*(gaussian((x-aValve-1.48)/3.45)+gaussian((x-bValve-1.48)/3.45)))
export const squeeze=x=>1-ramp((Math.abs(x)-8)/6.7)
export function pump(u){
  const expel=ramp((u-.13)/.303),refill=ramp((u-.631)/.278)
  const proximal=ramp((u-.013)/.104)*(1-ramp((u-.447)/.099))
  const distal=ramp((u-.559)/.064)*(1-ramp((u-.918)/.079))
  return {k:expel-refill,refill,distal,proximal}
}
const n=1680,h=2*half/n
const fill=new Float64Array(n+1),empty=new Float64Array(n+1)
for(let j=1;j<=n;j++){
  const x=h*(j-.5)-half,a=(radius(x)/R)**2*h
  fill[j]=fill[j-1]+a
  empty[j]=empty[j-1]+a*squeeze(x)
}
const m0=x=>fill[Math.round((x+half)/h)]
// The volume between corresponding points on the valves is three strokes.
// Marks form a periodic lattice, so the end and start frames match.
export const stroke=(m0(bValve)-m0(aValve))/3
export const origin=m0(aValve)
const pressure=stroke/empty[n]
for(let j=0;j<=n;j++)empty[j]*=pressure
export function diameters(x,k){
  const q=k*squeeze(x),y=1+.105*q
  return [y,(1-pressure*q)/y]
}
export const volume=k=>fill[n]-k*empty[n]
export const relativeVolume=k=>100*volume(k)/volume(0)
export const reservoir=k=>100*(1-k*stroke/(m0(bValve)-m0(aValve)))
function distance(q,k){
  let a=0,b=n
  while(b-a>1){
    const j=(a+b)>>1
    if(fill[j]-k*empty[j]<q)a=j
    else b=j
  }
  const m=fill[a]-k*empty[a],z=fill[b]-k*empty[b]
  return h*(a+(q-m)/(z-m))-half
}
// For a given transverse ordinate p the two attached edges lie on the
// curved wall. The free lips meet along a continuous line when open = 0.
export function cusp(x0,sign,p,u,open){
  const w=Math.max(0,1-p*p),x=x0+1.85+w*(-5.01+6.59*u)
  const r=radius(x),lift=.743*open
  const factor=1-(1-lift)*u*(1.185-.185*u)-.062*open*Math.sin(Math.PI*u)
  return [x,p*r,sign*r*Math.sqrt(w)*factor]
}
export const packets=[]
// Farthest-point samples of the admissible paths in volume coordinates.
// Tested over the whole cycle against both leaflet pairs and the wall.
const lanes=[
  [0.890326,-0.494727,0.242452,5.020953],
  [0.403366,0.675116,-0.193147,4.309722],
  [0.430461,-0.489313,-0.463582,3.237796],
  [0.76285,0.411286,0.459456,5.13774],
  [0.955391,0.116983,-0.319926,4.496501],
  [0.537737,-0.285478,0.558694,4.033291],
  [0.055501,0.595561,0.122527,4.56973],
  [0.574175,0.080631,-0.532587,3.438627],
  [0.404301,0.188026,0.169908,4.591279],
  [0.065193,-0.422628,-0.188482,4.744308],
  [0.68538,-0.339061,-0.16562,4.127169],
  [0.333579,-0.656586,0.152174,4.131942],
  [0.815698,0.020659,0.177739,4.437356],
  [0.590761,0.73276,0.187325,5.451698],
  [0.649688,0.415001,-0.205605,4.207056],
  [0.627919,-0.708176,0.233162,3.280938],
  [0.867486,0.517718,-0.447641,4.425681],
  [0.075228,0.051677,0.018729,4.137855],
  [0.439326,-0.184483,-0.014911,5.04789],
  [0.568424,0.145435,0.474289,4.281533],
  [0.363011,-0.017412,-0.588352,5.067263],
  [0.42714,0.481894,0.433552,6.00615],
  [0.89806,-0.305631,-0.531117,5.01327],
  [0.771655,0.753833,0.015965,5.402369],
  [0.721284,-0.356797,0.511711,0.149336],
  [0.77188,-0.041296,-0.414727,1.187345],
  [0.339133,-0.400152,0.376167,4.976746],
  [0.387947,0.00694,0.596965,3.858336],
  [0.367324,0.436029,-0.469914,5.054113],
  [0.629422,-0.283871,0.199228,1.19479],
  [0.340837,0.706299,0.156324,1.383622],
  [0.543995,-0.24567,-0.459742,2.641108],
  [0.450243,-0.727369,-0.113725,4.366895],
  [0.807163,-0.526583,-0.335712,5.689177],
  [0.83091,0.28799,-0.19135,3.257638],
  [0.598746,0.475627,0.435078,3.252405],
  [0.772243,0.065028,0.598675,4.44337],
  [0.988861,-0.645592,0.027117,5.699423],
  [0.656587,0.105388,0.082988,5.98062],
  [0.964125,0.202241,0.348644,2.216405],
  [0.849659,-0.228946,-0.117102,3.639008],
  [0.509515,0.460967,-0.010132,3.185715],
  [0.51935,0.124656,-0.100451,2.575101],
  [0.887155,-0.246899,0.438404,4.170874],
  [0.706128,-0.738773,-0.008034,2.761966],
  [0.840566,0.551443,0.197084,4.304809],
  [0.756351,0.262468,-0.515696,2.572378],
  [0.695264,0.501517,0.15118,5.619715],
  [0.799162,-0.226981,0.224351,4.245706],
]
for(const [f,y,z,phi] of lanes)for(let i=-3;i<5;i++){
  packets.push({m:origin+(i+f)*stroke,y,z,phi})
}
export function transport(packet,state){
  const q=packet.m+stroke*state.refill
  if(q<=0||q>=volume(state.k))return null
  const x=distance(q,state.k),r=radius(x)
  const [y,z]=diameters(x,state.k)
  const drift=.053*Math.cos(packet.phi+x*.147)
  const size=Math.min(.791,.966*(half-Math.abs(x)))*(.92+.079*Math.sin(packet.phi+x*.064))
  return [x,r*y*(packet.y+drift),r*z*(packet.z+.036*Math.sin(x*.169+packet.phi)),size]
}
