// Coordinates are in millimetres. Shading uses display colour, as do the
// anatomical mesh materials. Pulse phase and particle travel are independent.
export const common=`
uniform highp sampler2D frames;
uniform float clock,head,leader,scale,following,cut,countRows,span,distal,branches,stream,layer,illumination;
const float tau=6.28318530718;
#ifdef AXON
  const float slit=1.09;
#else
  const float slit=1.465;
#endif
struct Section {
  vec3 P;
  float r;
  vec3 U;
  float s;
  vec3 V;
  float t;
  float ox;
  float tissue;
  float q;
  float side;
};
Section frame(float id) {
  int k=int(id+.5);
  ivec2 ij=ivec2(4*(k%256),k/256);
  vec4 a=texelFetch(frames,ij,0);
  vec4 b=texelFetch(frames,ij+ivec2(1,0),0);
  vec4 c=texelFetch(frames,ij+ivec2(2,0),0);
  vec4 d=texelFetch(frames,ij+ivec2(3,0),0);
  return Section(a.xyz,a.w,b.xyz,b.w,c.xyz,c.w,d.x,d.y,d.z,d.w);
}
Section sectionAt(float q,float startIndex,float last,float total) {
  float i=clamp(q/total,0.,1.)*last;
  Section a=frame(startIndex+floor(i)),b=frame(startIndex+min(last,floor(i)+1.));
  float f=fract(i);
  return Section(mix(a.P,b.P,f),mix(a.r,b.r,f),mix(a.U,b.U,f),mix(a.s,b.s,f),
    mix(a.V,b.V,f),mix(a.t,b.t,f),mix(a.ox,b.ox,f),mix(a.tissue,b.tissue,f),q,mix(a.side,b.side,f));
}
Section blendAt(float q){return sectionAt(q,0.,countRows-1.,span);}
float beat(float s){
  float t=fract(1.25*clock-s*.00091);
  float load=smoothstep(.0,.11,t)*(1.-smoothstep(.115,.48,t));
  return load+.195*smoothstep(.36,.43,t)*(1.-smoothstep(.43,.58,t));
}
float calibre(Section row) {
  float side=step(.5,row.side);
  float dist=abs(row.s-head)*scale;
  float away=(1.-following)*smoothstep(220.,600.,dist)*smoothstep(2.,6.,scale);
  #ifdef AXON
    float px=clamp(row.r*scale*.94,4.35,83.+229.*following);
  #else
    float px=clamp(row.r*scale*.86,4.75,117.+212.*following);
    px*=1.+(.005+.039*max(0.,row.tissue))*beat(row.s);
  #endif
  px=mix(px,min(px,11.),away*.77);
  #ifdef AXON
    px*=mix(1.,.91,side);
  #endif
  return max(.001,px)/scale;
}
float context(Section row){
  if(row.side>.5)return branches*(1.-smoothstep(1.24,2.,row.side))*
    (1.-following*smoothstep(distal*.51,distal,abs(row.t-head)));
  return 1.-following*smoothstep(distal*.82,distal*1.42,abs(row.s-head));
}
vec4 projectRow(vec3 p,Section row) {
  vec4 v=projectionMatrix*modelViewMatrix*vec4(p,1.);
  return v;
}
float hash(float n){return fract(sin(n*.371+1.7)*4358.253);}
`

const vary=`
varying vec3 N;
varying vec4 life,local,form;
varying vec2 az;
varying float joint;
uniform float clock,scale,head,cut,illumination,layer,stream;
`
export const skinDetail=`
float scramble(vec3 p){
  p=fract(p*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float grain(vec3 p){
  vec3 b=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  vec2 h=vec2(0.,1.);
  return mix(mix(mix(scramble(b),scramble(b+h.yxx),f.x),mix(scramble(b+h.xyx),scramble(b+h.yyx),f.x),f.y),
    mix(mix(scramble(b+h.xxy),scramble(b+h.yxy),f.x),mix(scramble(b+h.xyy),scramble(b+h.yyy),f.x),f.y),f.z);
}
float thread(float u,float width) {
  float alias=clamp(fwidth(u),.0001,.48);
  return (1.-smoothstep(width,width+alias,abs(fract(u+.5)-.5)))*(1.-smoothstep(.15,.43,alias));
}
`
const lighting=skinDetail+`
vec3 lightDir(){return normalize(vec3(-.71*cos(illumination)+.55*sin(illumination),.63*cos(illumination)+.67*sin(illumination),.63));}
float spec(vec3 n,vec3 l,float hardness){return pow(max(0.,dot(n,normalize(vec3(0.,0.,1.)+l))),hardness);}
float power(float f){return f*f;}
vec3 axonColor(float z,float d,vec3 base,float node){
  float a=mix(clock-z,d*.00276,smoothstep(3.,21.,scale));
  float bright=max(exp(-abs(a)*15.),exp(-abs(d)*.042));
  float halo=exp(-abs(a)*7.);
  float cool=smoothstep(.025,.104,a)*(1.-smoothstep(.14,.7,a));
  base=mix(base,vec3(.11,.83,.94)*(.89+node*.59),cool*.88);
  base+=vec3(.32,.23,.09)*halo;
  return mix(base,vec3(1.,.96,.68)+vec3(.12,.17,.35)*node,bright);
}
`

export const wallVertex=common+`
varying vec3 N;
varying vec4 life,local,form;
varying vec2 az;
uniform highp sampler2D canals;
varying float joint;
vec2 openingAt(float id,vec2 direction){
  int row=int(id+.5);
  ivec2 at=ivec2(96*(row%16),row/16);
  float x=fract(atan(direction.y,direction.x)/tau)*96.;
  int j=int(floor(x));
  vec2 a=texelFetch(canals,at+ivec2(j%96,0),0).rg;
  vec2 b=texelFetch(canals,at+ivec2((j+1)%96,0),0).rg;
  return mix(a,b,fract(x))*2.-1.;
}
#ifdef LIP
 attribute float edge;
#endif
void main(){
  Section row=frame(position.x);
  float radius=calibre(row);
  float visible=context(row);
  vec2 dir=position.yz;
  vec2 vn=vec2((normalMatrix*row.U).z,(normalMatrix*row.V).z);
  float viewSize=length(vn);
  vec2 facing=vn/max(.00001,viewSize);
  float outer=1.;
  float strip=0.;
  float seam=0.;
  #ifdef AXON
    float thick=.151;
  #else
    float thick=mix(.083,.159,smoothstep(-.9,.85,row.tissue))*(.62+.38*abs(row.tissue));
  #endif
  #ifdef LINING
    outer=1.-thick;
  #endif
  #ifdef LIP
    strip=position.z;
    seam=edge;
    float angle=position.y;
    if(abs(edge)>.1){
      angle=atan(vn.y,vn.x)+edge*slit;
      visible*=step(.5,cut)*(1.-step(1.5,cut))*smoothstep(.08,.26,viewSize);
    }
    dir=vec2(cos(angle),sin(angle));
    outer=1.-thick*(1.-strip)+.014*(strip-.5);
  #endif
  vec3 normalW=dir.x*row.U+dir.y*row.V;
  float fold=dot(dir,vec2(sin(row.q*.38),cos(row.q*.23)));
  float oval=1.+.009*fold+.008*(dir.x*dir.x-dir.y*dir.y)*sin(row.q*.27);
  vec3 p=row.P+normalW*radius*outer*oval;
  N=normalMatrix*normalW;
  az=dir;
  life=vec4(row.s,row.t,row.ox,row.tissue);
  local=vec4(row.q,row.side,radius*scale,visible);
  form=vec4(dot(dir,facing)-cos(slit),strip,seam,viewSize);
  joint=1.;
  if(branches>.5){
    vec2 d=openingAt(position.x,dir);
    #ifdef LIP
      joint=mix(d.y,d.x,strip);
    #elif defined(LINING)
      joint=d.y;
    #else
      joint=d.x;
    #endif
    if(row.side<.5)joint=mix(joint,1.,smoothstep(.59,.83,abs(row.s-head)/distal));
  }
  gl_Position=visible<=.00001&&row.side>0.&&branches<.5?vec4(0.,0.,2.,1.):projectRow(p,row);
}
`
export const wallFragment=vary+lighting+`
void main(){
  if(local.w<.015)discard;
  #ifdef LINING
    // At fast bends the two moving walls can diverge from their mean
    // section by a few percent. Keep the inside lining as a recessed
    // background, always behind the active wall and the passing cells.
    float recessed=1.-smoothstep(-.125,-.025,joint);
    gl_FragDepth=min(.99999,gl_FragCoord.z+.041*recessed);
  #else
    if(joint<-.082)discard;
  #endif
  float weld=1.-smoothstep(.0,.56,max(0.,joint));
  bool neighbour=local.y>.5;
  float opening=step(.5,cut)*(1.-step(1.5,cut));
  float solid=step(1.5,cut);
  float zoom=smoothstep(5.,30.,local.z);
  float shell=abs(life.w);
  float a=atan(az.y,az.x)/6.283185307;
  float longitudinal=local.x;
  vec3 n=normalize(N);
  vec3 l=lightDir();
  float direct=max(0.,dot(n,l));
  float glint=spec(n,l,42.);
  float rim=1.-abs(n.z);
  vec2 polar=normalize(az+vec2(.0001));
  float cells=grain(vec3(polar*6.13,longitudinal*.37))-.5;
  float relief=grain(vec3(polar*28.,longitudinal*1.61))-.5;
  float wobble=sin(longitudinal*.97+a*18.8496)+.63*sin(longitudinal*.483-a*12.566);
  float fiber=thread(a*47.+.47*wobble+.82*cells+.081*longitudinal,.029);
  float fine=thread(a*94.+.58*sin(longitudinal+a*25.133)+.34*relief-.13*longitudinal,.018);
  float across=thread(longitudinal*.983+.256*sin(a*12.566+longitudinal*.7)+.42*cells,.038);
  float distancePx=(head-life.x)*scale;
  float focus=exp(-abs(distancePx)*.0175);
  float mark=exp(-abs(distancePx)*.095);
  float pulse=fract(clock*1.25-life.x*.00091);
  float beat=power(max(0.,cos((pulse-.152)*6.28318)))*max(0.,life.w);
  vec3 tissue,deep,soft;
  #ifdef AXON
    tissue=vec3(.835,.618,.337);
    deep=vec3(.232,.105,.054);
    soft=vec3(1.,.901,.703);
    if(!neighbour)tissue=mix(tissue,axonColor(life.y,distancePx,tissue,.4),mix(.94,.073,zoom));
  #else
    float ox=smoothstep(.055,.945,life.z);
    tissue=mix(vec3(.133,.435,.693),vec3(.74,.162,.148),ox);
    deep=mix(vec3(.019,.059,.161),vec3(.189,.009,.038),ox);
    soft=mix(vec3(.492,.806,.926),vec3(.968,.539,.428),ox);
    tissue*=1.+.112*beat;
  #endif
  if(neighbour){
    float quiet=smoothstep(1.02,1.44,local.y);
    tissue=mix(tissue,vec3(.18,.212,.235),.19*quiet);
    deep=mix(deep,vec3(.059,.097,.128),.22*quiet);
    soft*=1.-quiet*.13;focus=0.;mark=0.;
  }
  #ifdef LIP
    if(opening>.5&&abs(form.z)<.5&&form.x>0.)discard;
    float band=form.y;
    float middle=mix(.44,.759,smoothstep(-.8,.82,life.w));
    vec3 col=mix(soft,tissue*.92,smoothstep(.085,.18,band));
    col=mix(col,soft*.81+vec3(.15,.1,.074),smoothstep(middle-.036,middle+.05,band));
    col+=.126*(thread(band,.048)+thread(band-.154,.031)+thread(band-middle,.03));
    col*=.86+.194*direct+.087*across+.131*cells+.125*relief;
    gl_FragColor=vec4(col+soft*.12*weld,local.w*(.87+.13*solid));
  #else
    #ifdef LINING
      vec3 inner=-n;
      float grazing=smoothstep(.29,.92,rim);
      float sideLight=.62+.24*dot(inner,l)+.12*abs(n.z);
      float ring=a*35.+.15*sin(18.84955*a+.99*longitudinal)+.22*cells;
      float m=longitudinal*.42+.142*wobble+.49*mod(floor(ring),2.)+.07*relief;
      float tiles=thread(m,.014)+thread(ring,.015);
      vec2 uv=fract(vec2(ring,m))-.5;
      float nucleus=1.-smoothstep(.119,.205,length(uv*vec2(1.43,.968)));
      vec3 c=mix(deep,tissue,.223+.46*grazing);
      c*=sideLight*(1.+zoom*(.102*cells+.023*relief-.107*tiles-.175*nucleus));
      c+=soft*(.092*spec(inner,l,18.)+.012*shell);
      #ifdef AXON
        c+=tissue*(.2+.22*focus);
      #else
        c+=tissue*(.064+.079*beat+.064*focus);
        if(neighbour&&stream>.5)c+=soft*.209*power(max(0.,cos(1.23*longitudinal-19.*clock+a*6.28)));
      #endif
      c+=soft*weld*(.106+.24*spec(inner,l,6.))*(1.-recessed);
      gl_FragColor=vec4(mix(c,deep*.8+tissue*.135,recessed*.81),local.w);
    #else
      if(opening>.5&&form.x>0.&&form.w>.12)discard;
      float wrap=.337+.523*direct+.215*max(0.,dot(n,vec3(.73,-.64,.27)))+.173*n.z;
      float structure=zoom*(.129*fiber+.069*fine+.037*across+.256*cells+.127*relief);
      vec3 c=mix(tissue,soft,.095+.18*shell)*wrap;
      c+=soft*structure*.719;
      // Fine vessels in the outer connective tissue. Shown only on
      // larger conduits or peripheral nerves, as a surface detail.
      float t=longitudinal;
      float loop=a*3.+.064*sin(t*.372+6.283*a)+.106*sin(.132*t)+.06*cells;
      float turn=fract(t*.057+.38*mod(floor(loop+.5),3.));
      float branch=loop-.34*smoothstep(.13,.75,turn)+.023*sin(.56*t);
      float ends=smoothstep(.12,.16,turn)*(1.-smoothstep(.33,.86,turn));
      float drift=thread(loop,.006)*(.569+.219*sin(.41*t))+.63*thread(branch,.004)*ends;
      float small=thread(loop+.056+.025*sin(.56*t),.004)*.457;
      float large=zoom*shell*smoothstep(.78,2.44,local.z/scale);
      c=mix(c,vec3(.379,.071,.092),min(1.,large*drift));
      c=mix(c,vec3(.108,.151,.277),large*small);
      float opposite=spec(n,normalize(vec3(.63,-.52,.38)),61.);
      c+=vec3(.356,.392,.435)*glint*(.94+.34*relief)+vec3(.143,.186,.23)*opposite;
      c+=soft*(.242*power(rim)+.042*beat)+vec3(.12,.09,.052)*spec(n,l,9.);
      c*=1.-.456*smoothstep(.78,1.,rim);
      float alpha=.034+.049*zoom*shell+.39*glint+.743*pow(rim,1.93)+.036*beat;
      #ifdef AXON
        alpha+=.04*shell+.28*mark;
        if(!neighbour)c=mix(c,axonColor(life.y,distancePx,c,.25),mix(.98,.152,zoom*(1.-solid)));
      #else
        c+=vec3(.145,.097,.064)*mark;
      #endif
      if(neighbour){
        #ifndef AXON
        if(stream>.5){
          float phase=fract(.226*longitudinal-2.7*clock+.31*sin(a*6.28));
          float fleck=smoothstep(.07,.88,phase)*(1.-smoothstep(.88,1.,phase));
          c+=soft*(.09+.293*power(fleck))*thread(9.*a+.06*t,.047);
        }
        #endif
        alpha=max(.23*smoothstep(1.,1.4,local.y),alpha);
      }
      c=mix(c,c*.83+soft*.157,weld);
      alpha=mix(alpha,.925,opening);
      gl_FragColor=vec4(c,min(1.,mix(alpha,1.,solid))*local.w);
    #endif
  #endif
}
`
