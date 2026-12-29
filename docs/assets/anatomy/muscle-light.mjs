import {skinDetail} from './conduit-light.mjs'

// Transverse texture coordinates stay in the rest pose. Both the fine
// fascicles and the pearly fibres of the tendons move with their tissue.
export const muscleVertex=`
attribute vec4 shade;
attribute vec2 strand;
attribute float longitudinal;
attribute float element;
attribute vec3 midNormal,endNormal;
uniform float shortening,reference;
varying vec3 N,coord;
varying vec2 material;
varying float axialZ;
void main(){
  float u=reference<.5?shortening:0.;
  vec3 direction=mix(mix(normal,midNormal,u),mix(midNormal,endNormal,u),u);
  N=normalMatrix*normalize(direction);
  coord=vec3(strand/96.,longitudinal);
  material=vec2(shade.w,element);
  axialZ=position.z;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
export const muscleFragment=skinDetail+`
varying vec3 N,coord;
varying vec2 material;
uniform float shortening,reference,exposure,silk,rings;
uniform float optical,eyeCut;
varying float axialZ;
void main(){
  if(eyeCut>0.&&axialZ>eyeCut)discard;
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
  float rim=1.-abs(n.z);
  if(reference>1.5){
    float silhouette=1.-smoothstep(.06,.345+min(.345,fwidth(n.z))*.68,abs(n.z));
    vec3 cyan=mix(vec3(.341,.667,.793),vec3(.764,.938,1.),silhouette);
    gl_FragColor=vec4(cyan,(.102+.625*silhouette)*smoothstep(.012,.31,shortening));
    return;
  }
  float activePose=shortening*(1.-reference);
  float s=coord.z;
  float part=material.y;
  vec2 q=coord.xy;
  float dist=length(fwidth(q));
  float detail=1.-smoothstep(.38,1.9,dist);
  float fine=1.-smoothstep(.095,.72,dist);
  float region=grain(vec3(q*.129,s*1.67+part*.73));
  float bundle=grain(vec3(q*.416,s*2.6+part*.307));
  vec2 threadPos=q+.53*(bundle-.5)+.19*sin(6.283*s+region*3.4);
  float sheen=grain(vec3(threadPos*1.16,part*.071+s*1.38));
  float fibres=grain(vec3(threadPos*3.24,s*3.17))-.5;
  float fibril=grain(vec3(q*9.6,s*5.2))-.5;
  float sheet=smoothstep(.603,.895,sheen+.165*(bundle-.5))*(.23+.77*detail);
  float nearEdge=(1.-rings)*(1.-smoothstep(.02,.23,min(s,1.-s)));
  float strain=smoothstep(.03,.46,activePose)*(1.-.4*nearEdge);
  float pulse=sin(3.14159*activePose)*exp(-9.*abs(s-activePose));
  vec2 slope=fwidth(q);
  float side=smoothstep(-.4,.4,(slope.x-slope.y)/max(.001,slope.x+slope.y));
  float twine=grain(vec3(q*1.78,s*2.7+part*.19));
  vec2 threads=q*5.25+.78*twine+.59*sheen+.11*sin(41.*s+q*.17);
  float fibrils=mix(thread(threads.y,.067),thread(threads.x,.071),side)*fine;
  float relief=(region-.5)*.168+(bundle-.5)*.196+(sheen-.5)*.157*detail+
    fibres*.157*detail+fibril*.098*fine+.051*fibrils;
  float height=(twine+fibres*.65+.46*sheen)*detail+(fibril*.31+.21*fibrils)*fine;
  vec2 slopeXY=vec2(dFdx(height),dFdy(height));
  n=normalize(n-vec3(slopeXY*min(.41,.026/max(.012,dist)),0.));
  float occlusion=clamp(1.03-material.x*.94,.23,1.);
  vec3 muscle=mix(vec3(.527,.107,.136),vec3(.876,.227,.198),.47+.41*strain+.24*relief);
  muscle+=vec3(.039,.039,.037)*(1.-strain);
  muscle=mix(muscle,vec3(.979,.723,.578),.069*(1.-strain)+.248*sheet+.15*nearEdge+.091*fibrils);
  muscle+=.118*(bundle-.5)*vec3(.97,.609,.49);
  vec3 tendon=mix(vec3(.642,.582,.531),vec3(.974,.932,.839),.56+.18*sheen+.29*(bundle-.5));
  tendon+=vec3(.07,.077,.081)*(sheet+.62*fibres*detail+.72*fibrils);
  vec3 base=mix(muscle,tendon,silk);
  float c=cos(exposure),h=sin(exposure);
  vec3 key=normalize(vec3(-.69*c+.71*h,.71*c+.69*h,.68));
  vec3 fill=normalize(vec3(.72*c-.23*h,.29*c+.73*h,.44));
  vec3 edge=normalize(vec3(.17,-.87,-.33));
  vec3 eye=vec3(0.,0.,1.);
  float wrap=clamp((dot(n,key)+.19)/1.19,0.,1.);
  float back=max(0.,dot(n,edge));
  float sky=max(0.,dot(n,fill));
  float spec=pow(max(0.,dot(n,normalize(key+eye))),mix(35.,23.,silk));
  float small=pow(max(0.,dot(n,normalize(fill+eye))),71.);
  float micro=clamp(.83+(sheen-.5)*.61+(bundle-.5)*.34+fine*fibres*.7,.21,1.48);
  vec3 light=vec3(.361,.319,.344)+vec3(.743,.709,.649)*wrap+
    vec3(.204,.226,.261)*sky+vec3(.355,.284,.243)*back;
  vec3 col=base*(light+relief)*mix(.21,1.,occlusion);
  col+=vec3(.139,.031,.013)*max(0.,1.-wrap)*occlusion*(1.-silk);
  col+=spec*micro*vec3(.269,.247,.213)*occlusion;
  col+=small*micro*vec3(.153,.192,.208)*occlusion;
  col+=pow(rim,2.77)*vec3(.231,.283,.306)*(.41+.59*sky)*occlusion;
  col+=pulse*vec3(.112,.051,.021)*(1.-silk)*occlusion;
  if(optical>0.5&&optical<1.5){
    vec3 fill=mix(vec3(.197,.441,.569),vec3(.828,.954,.958),.32*wrap+.47*pow(rim,.84)+.13*sky);
    col=fill+pow(rim,2.)*.18+spec*vec3(.59,.58,.54)+small*.41;
  }else if(optical>1.5&&optical<2.5)col=vec3(.93,.847,.69)*(light+.09);
  else if(optical>2.5)col=vec3(.73,.316,.231)*light+vec3(.11,.035,.025)+spec*.24;
  gl_FragColor=vec4(col,1.);
}`
