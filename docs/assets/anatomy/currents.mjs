import {common,skinDetail} from './conduit-light.mjs'

// A bounded, phase-driven flow along a selected vessel. Transport has an
// analytic time integral so scrubbing forward and backward is reproducible.
// A radial profile, a travelling pressure wave and secondary motion have
// independent rates. These are illustrative velocities, not cardiac output.
export const plasmaVertex=common+`
attribute vec4 seed;
#ifdef SIDEFLOW
  attribute vec4 branchInfo;
#endif
varying vec3 N,C;
varying vec4 ink;
void main(){
  float hero=1.-step(0.,seed.w);
  float lane=seed.y,rotation=seed.z*tau,salt=hero>.5?.85:seed.w;
  // Integrate the teaching cursor and a smaller cardiac component. The
  // same absolute time always gives the same phase, even on a seek.
  float rate=1.148-.53*lane*lane;
  float speed=12.*rate;
  #ifdef SIDEFLOW
    float lim=branchInfo.z;
    float startIndex=branchInfo.x;
    float last=branchInfo.y;
  #else
    float lim=span;
    float startIndex=0.;
    float last=countRows-1.;
  #endif
  float base=seed.x*lim+rate*(leader*.88+clock*10.8);
  float u=fract(base/lim)*lim;
  float dt=0.;
  #ifdef LINE
    dt=mix(.21,.49,salt)*(1.-uv.x);
    u-=dt*speed;
  #endif
  float limit=min(lim*.33,4.);
  float gate=smoothstep(0.,limit,min(u,lim-u));
  float phase=tau*(clock*1.25-dt*1.25-u*.0011);
  float pressure=-.067*cos(phase)-.012*cos(phase*2.-.52);
  // Only a small residual pulsation remains in the systemic veins.
  Section ref=frame(startIndex+clamp(u/lim,0.,1.)*last);
  float driven=.13+.87*smoothstep(-.8,.85,ref.tissue);
  float q=mix(u+speed*pressure*driven*gate*min(1.,lim*.06),leader,hero);
  Section row=sectionAt(q,startIndex,last,lim);
  #ifdef SIDEFLOW
    // Turn out of the parent (arterial) or gently merge into it (venous).
    // Direction comes from the oriented graph, independent of oxygenation.
    float dir=sign(branchInfo.w);
    float distanceAlong=dir>0.?q:lim-q;
    float atFork=abs(branchInfo.w)-1.;
    Section parent=blendAt(atFork);
    float transition=min(.39*lim,1.58*sqrt(max(.1,parent.r)));
    if(distanceAlong<transition){
      float weight=1.-clamp(distanceAlong/transition,0.,1.);
      Section inward=blendAt(atFork-dir*weight*transition);
      row.P=mix(row.P,inward.P,weight*weight);
      row.r=min(row.r,mix(row.r,parent.r*.62,weight));
    }
  #endif
  float width=calibre(row);
  float size=width*scale;
  float edge=smoothstep(0.,max(.005,min(lim*.095,1.37)),min(q,lim-q));
  float seedFade=context(row)*mix(edge,1.,hero);
  vec3 axis=normalize(cross(row.U,row.V));
  float roll=rotation+row.q*.047+.23*sin(row.q*.166+lane*3.)+.093*sin(row.q*.355+rotation);
  float off=lane*(.994+.026*sin(row.q*.177+rotation+lane));
  vec3 away=cos(roll)*row.U+sin(roll)*row.V;
  vec3 around=cross(axis,away);
  vec3 center=row.P+width*off*away;
  vec4 eye=modelViewMatrix*vec4(center,1.);
  vec4 screen=projectionMatrix*eye;
  // Every vertex of a disc has the same centre. The ends of a streak
  // have different centres and must be clipped together by the GPU.
  #ifndef LINE
    if(seedFade<=.001||max(abs(screen.x),abs(screen.y))>1.55){
      gl_Position=vec4(0.,0.,2.,1.);return;
    }
  #endif
  float focus=exp(-abs(row.s-head)*scale*.018);
  float ox=smoothstep(.03,.97,row.ox);
  float shade=.83+.17*salt+.122*focus+.035*sin(phase);
  #ifdef SIDEFLOW
    shade*=.902;
  #endif
  float margin=1.-off;
  #ifdef CELL
    float tilt=1.06+.69*sin(row.q*.143+rotation+clock*(.9+lane)+salt*4.);
    vec3 n=axis*cos(tilt)+away*sin(tilt);
    if(hero>.5){
      vec3 eyeAxis=vec3(modelViewMatrix[0].z,modelViewMatrix[1].z,modelViewMatrix[2].z);
      n=normalize(.64*n+eyeAxis);
      around=normalize(cross(n,mix(axis,away,step(.93,abs(dot(n,axis))))));
    }
    vec3 tangent=cross(around,n);
    mat3 basis=mat3(around,n,tangent);
    float px=min(37.,mix(.32,.148,smoothstep(4.,24.,size))*size);
    px=mix(px,clamp(.18*size,4.35,44.),hero);
    float factor=seedFade*mix(.804+.173*salt,1.,hero);
    #ifdef SIDEFLOW
      factor*=.867;
    #endif
    // At low magnification discs are symbols. Reserve the centre
    // for the selected one and reduce the size of its neighbours.
    float separation=abs(row.s-head)*scale;
    factor*=mix(.12+.88*smoothstep(0.,1.,(separation+size*off-4.)/6.),1.,hero);
    vec3 localPos=basis*position;
    center+=localPos*px*factor/scale;
    N=normalMatrix*basis*normal;
    C=mix(vec3(.53,.043,.115),vec3(.945,.093,.083),ox)*shade;
    gl_Position=projectRow(center,row);
    gl_Position.z-=.043*hero;
    ink=vec4(margin,focus,hero,length(position.xz));
  #else
    vec3 blood=mix(vec3(.092,.58,1.),vec3(1.,.159,.062),ox);
    float lightPulse=smoothstep(.02,.85,margin);
    C=blood*shade;
    N=normalMatrix*away;
    #ifdef LINE
      vec3 viewAxis=normalMatrix*axis;
      vec2 side=vec2(-viewAxis.y,viewAxis.x)/max(.001,length(viewAxis.xy));
      float sizePx=clamp(size*.028,.92,1.56)*(.83+salt*.47)*(.52+.48*uv.x);
      eye.xy+=side*((uv.y*2.-1.)*sizePx/scale);
      float alpha=(.53+.46*salt)*smoothstep(.01,.27,length(viewAxis.xy));
      #ifdef SIDEFLOW
        alpha*=.76;
      #endif
      ink=vec4(uv,alpha*seedFade,focus);
    #else
      float sizePx=clamp(size*(.24+.19*salt),1.25,22.);
      eye.xy+=position.xy*sizePx*2./scale;
      ink=vec4(uv,(.154+.154*lightPulse)*seedFade,focus);
    #endif
    gl_Position=projectionMatrix*eye;
  #endif
}
`

// The number and spacing of represented nodes are enlarged for the route.
// The calibrated single-fibre example has its own distance and time units.
const profile=`
uniform highp sampler2D kinetics;
uniform float hasKinetics;
vec4 signalAt(float age,float bare){
  float v=smoothstep(-.13,.14,age)*(1.-smoothstep(.31,.9,age));
  vec4 state=vec4(v,exp(-abs(age-.16)*9.),v*smoothstep(.03,.46,age),v);
  float u=clamp(.5*(age+.5),0.,1.);
  if(hasKinetics>.5)state=textureLod(kinetics,vec2((.5+511.*u)/512.,.25+.5*bare),0.);
  return state;
}
`
const nerve=profile+`
const float perLength=.222;
const float opening=.972;
float braid(float q,float lane){return (lane-1.)*1.04719755+.12*sin(q*.093+lane)+q*.016;}
vec3 primaryOffset(Section row){
  float angle=braid(row.q,0.);
  return .011*sin(row.q*.17)*(cos(angle)*row.U+sin(angle)*row.V);
}
`
// Illustrative transmembrane currents. A particle stays at its own
// longitudinal position and crosses the axolemma locally. Only the
// excitation wave propagates from one release site to the next.
export const ionVertex=common+nerve+`
uniform float unmyelinated;
varying vec4 ion;
void main(){
  float i=float(gl_InstanceID);
  float nearQ=clamp(leader,0.,span);
  float bare=unmyelinated*step(.5,blendAt(nearQ).tissue);
  float groups=mix(4.,24.,bare);
  float k=mod(i,groups)+floor(nearQ*perLength*groups*.25)-groups*.5;
  float site=k*4./groups;
  float q=site/perLength;
  float outward=step(96.,i);
  float number=floor(mod(i,96.)/groups);
  float noise=hash(site+number*2.7+outward);
  float age=leader*perLength-site;
  float t=(age+.044-.167*noise-outward*(.193+.315*noise))/mix(.292,.528,outward);
  if(q<0.||q>span||t<=0.||t>=1.){
    gl_Position=vec4(0.,0.,2.,1.);ion=vec4(0.);return;
  }
  vec4 state=signalAt(age,bare);
  float flux=mix(state.g,state.b,outward);
  float offset=(hash(site+number+45.7)-.5)*mix(.052,.15,bare);
  Section row=blendAt(clamp(q+offset/perLength,0.,span));
  float radius=calibre(row);
  float pixels=radius*scale;
  float fade=context(row)*smoothstep(11.,29.,pixels)*smoothstep(.0,.17,t)*(1.-smoothstep(.82,1.,t));
  fade*=smoothstep(.002,.31,flux);
  float spin=number*2.39996+site*2.2+noise*.65+outward*1.04;
  vec3 radial=cos(spin)*row.U+sin(spin)*row.V;
  float progress=mix(t,1.-t,outward);
  float distanceToAxis=mix(.413,.087,smoothstep(0.,1.,progress))-.034*bare;
  vec3 p=row.P+(primaryOffset(row)+radial*distanceToAxis)*radius;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  vec3 dir=normalMatrix*radial;
  float facing=smoothstep(-.17,.82,dir.z);
  float size=clamp(pixels*.056,2.38,6.1)*(.82+noise*.29)*(.84+.2*flux);
  vec2 along=dir.xy/max(.01,length(dir.xy))*mix(-1.,1.,outward);
  vec2 across=vec2(along.y,-along.x);
  eye.xy+=(position.x*across+2.35*position.y*along)*2.*size/scale;
  gl_Position=projectionMatrix*eye;
  gl_Position.z-=.001*step(.12,dir.z);
  ion=vec4(2.*uv-1.,fade*(.17+.83*facing),outward);
}
`
export const ionFragment=`
varying vec4 ion;
void main(){
  vec2 p=vec2(ion.x,2.35*(ion.y-.36));
  float r=dot(p,p);
  float fall=1.-smoothstep(.154,.7,r);
  float tail=exp(-6.8*p.x*p.x)*smoothstep(-1.,.26,ion.y)*(1.-smoothstep(.3,.57,ion.y));
  vec3 c=mix(vec3(.031,.706,1.),vec3(.718,.297,1.),ion.w);
  vec2 h=p+vec2(.125,-.152);
  c=mix(c,vec3(.95,.992,1.),.96*exp(-7.3*dot(h,h)));
  gl_FragColor=vec4(c,min(1.,.64*tail+fall)*ion.z);
}
`
export const plasmaFragment=`
varying vec3 N,C;
varying vec4 ink;
uniform float illumination,layer;
void main(){
  #ifdef CELL
    vec3 n=normalize(N);
    vec3 l=normalize(vec3(-.57+.84*sin(illumination),.68*cos(illumination),.64));
    float spec=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),34.);
    float rim=pow(1.-clamp(n.z,0.,1.),1.79);
    float wall=smoothstep(.21,.74,ink.x);
    float fold=smoothstep(.08,.75,ink.w);
    vec3 col=C*(.458+.177*wall+.142*fold+.415*max(0.,dot(n,l)))+.51*spec+vec3(.39,.181,.113)*rim;
    col+=.073*vec3(.83,.57,.45)*ink.y;
    col+=vec3(.3,.08,.063)*max(0.,dot(n,vec3(.66,-.56,.36)))*fold;
    col=mix(col,vec3(1.,.817,.335),ink.z*(.13+.85*max(rim,smoothstep(.929,.998,ink.w))));
    gl_FragColor=vec4(col,1.);
  #else
    vec2 p=ink.xy*2.-1.;
    #ifdef LINE
      float a=1.-smoothstep(.38,1.,abs(p.y));
      float core=exp(-5.*p.y*p.y);
      float glint=exp(-(1.-ink.x)*12.);
      vec3 spark=mix(vec3(.51,1.,1.),vec3(1.,.842,.476),smoothstep(.21,.57,C.r));
      vec3 color=mix(C,spark,core*(.31+.64*glint));
      gl_FragColor=vec4(color,a*pow(max(0.,ink.x),1.26)*ink.z*(layer>.5?1.22:.87));
    #else
      float a=1.-smoothstep(.0,1.,dot(p,p));
      gl_FragColor=vec4(C*vec3(.895,.78,.88),ink.z*a*a*.68);
    #endif
  #endif
}
`

export const fiberVertex=common+nerve+`
varying vec3 N;
varying vec4 life,tube;
varying vec4 az;
uniform float unmyelinated;
void main(){
  Section row=frame(position.x);
  float radius=calibre(row);
  #ifdef OTHER
    float lane=float(gl_InstanceID)+1.;
    float mainFiber=0.;
  #else
    float lane=0.;
    float mainFiber=1.;
  #endif
  float angle=braid(row.q,lane);
  float offset=.582+.014*cos(2.*lane+row.q*.141);
  float coord=row.q*(perLength+.017*sin(2.712*lane))+.173*lane;
  float gap=abs(fract(coord+.5)-.5);
  float bare=unmyelinated*mainFiber*step(.5,row.tissue);
  float coat=(1.-bare)*smoothstep(.036,.131,gap);
  vec2 facing=vec2((normalMatrix*row.U).z,(normalMatrix*row.V).z);
  facing/=max(.14,length(facing));
  vec2 dir=position.yz;
  #ifdef LAMELLA
    float cutAngle=atan(facing.y,facing.x)+opening*position.y;
    dir=vec2(cos(cutAngle),sin(cutAngle));
  #endif
  vec3 normalW=dir.x*row.U+dir.y*row.V;
  vec3 axis=cos(angle)*row.U+sin(angle)*row.V;
  float x=.166+.041*coat-.035*bare;
  float width=mix((.216+.021*sin(lane*4.68))*(.599+.401*coat),x+.113*coat,mainFiber);
  #ifdef AXOPLASM
    width=x;
  #endif
  #ifdef LAMELLA
    width=mix(x*.99,width*1.018,position.z);
  #endif
  float show=context(row);
  #ifdef BRANCH
    show*=smoothstep(1.02,1.2,row.side);
  #endif
  vec3 world=row.P+radius*(mix(axis*offset,primaryOffset(row),mainFiber)+normalW*width);
  N=normalMatrix*normalW;
  az=vec4(dir,dot(dir,facing),dot(vec2(cos(angle),sin(angle)),facing));
  #ifdef LAMELLA
    az.z=position.z;
    az.w=length(facing);
  #endif
  life=vec4(row.s,row.t,coord,mainFiber);
  tube=vec4(show,row.tissue,radius*scale,coat);
  gl_Position=projectRow(world,row);
}
`
export const fiberFragment=skinDetail+profile+`
varying vec3 N;
varying vec4 life,tube;
varying vec4 az;
uniform float clock,head,scale,illumination,unmyelinated,cut,leader;
void main(){
  if(tube.x<.025)discard;
  float primary=life.w;
  float d=(head-life.x)*scale;
  float lag=mix(clock-life.y,d*.00276,smoothstep(3.,21.,scale));
  float zoom=smoothstep(4.,15.,tube.z);
  float u=life.z;
  float node=(1.-smoothstep(.033,.077+min(.26,fwidth(u)),abs(fract(u+.5)-.5)));
  float bare=unmyelinated*primary*step(.5,tube.y);
  float myelin=(1.-bare)*zoom;
  node*=myelin;
  float timeFromNode=.222*leader-floor(u+.5);
  float nextNode=exp(-19.*timeFromNode*timeFromNode);
  float peak=max(exp(-abs(lag)*18.),exp(-abs(d)*.078));
  float opacity=1.;
  float luminous=max(exp(-abs(lag)*8.5),exp(-abs(d)*.029));
  float recovering=smoothstep(.022,.114,lag)*(1.-smoothstep(.2,.866,lag));
  float age=.222*leader-u;
  vec4 state=vec4(0.);
  #ifndef OTHER
    vec4 core=signalAt(age,bare);
    state=signalAt(mix(timeFromNode,age,bare),bare);
    float conducting=mix(core.r,state.r,node);
    float current=max(state.g*(node+bare),core.g*.77);
    float closeup=smoothstep(9.,25.,tube.z);
    recovering=mix(recovering,core.a*.91,closeup);
    peak=mix(peak,max(.51*current+.27*conducting,peak*.74),closeup);
    luminous=mix(luminous,max(.75*core.r,luminous*.66),closeup);
    nextNode=mix(nextNode,state.g,closeup);
  #endif
  float lit=mix(.22,.97,primary);
  #ifdef OTHER
    // The six neighbouring fibres are passive. Remove the nearest
    // strands in a longitudinal section to expose the selected one.
    float nearSide=smoothstep(.22,.67,az.w);
    opacity=mix(.96,.108,nearSide);
    if(cut>.5)opacity=1.-smoothstep(.39,.51,az.w);
    if(opacity<.003)discard;
    peak=0.;
    luminous*=.091;
    recovering=0.;
    nextNode=0.;
  #elif defined(AXOPLASM)
    myelin=0.;
  #elif defined(LAMELLA)
    if(bare>.5||tube.w<.04||az.w<.21)discard;
    float relief=thread(az.z*4.8+.13*sin(21.*u),.07);
    vec3 cutColor=mix(vec3(.593,.316,.145),vec3(.997,.876,.631),smoothstep(.07,.88,az.z));
    cutColor+=.258*relief+.198*thread(az.z,.032);
    cutColor*=.83+.184*tube.w;
    gl_FragColor=vec4(cutColor+vec3(.21,.156,.035)*luminous,tube.x);
    return;
  #else
    if(bare>.5||tube.w<.036)discard;
    if(cut>.5&&az.z>cos(.972))discard;
    opacity=mix(.776,.31,smoothstep(.39,.985,az.z));
    if(cut>.5)opacity=1.;
  #endif
  vec3 axon=mix(vec3(.55,.245,.096),vec3(.948,.529,.146),primary);
  vec3 sheath=mix(vec3(.802,.686,.527),vec3(1.,.915,.739),primary);
  vec3 base=mix(axon,sheath,myelin*tube.w);
  base=mix(base,vec3(.104,.744,.871),recovering*(.77+.22*lit));
  vec3 n=normalize(N),l=normalize(vec3(-.62*cos(illumination)+.54*sin(illumination),.66*cos(illumination)+.71*sin(illumination),.66));
  float diffuse=.336+.512*max(0.,dot(n,l))+.184*abs(n.z);
  float glint=pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),38.);
  float theta=atan(az.y,az.x)/6.283185307;
  vec2 polar=normalize(az.xy+vec2(.0001));
  float haze=grain(vec3(polar*6.92,u*6.04))-.5;
  float grainy=grain(vec3(polar*17.,u*18.))-.5;
  float strand=thread(theta*19.+.18*sin(u*11.+theta*12.566)+.33*haze,.04);
  float soft=abs(fract(u+.5)-.5);
  float bands=thread(soft-.092,.009)*zoom*myelin;
  float collars=thread(soft*47.+.051*sin(6.283*theta),.073)*smoothstep(.018,.062,soft)*(1.-smoothstep(.078,.149,soft));
  float edge=pow(max(0.,1.-abs(n.z)),2.68);
  float textureF=zoom*(.106*haze+.061*grainy+.046*strand-.137*collars*myelin);
  vec3 col=base*(diffuse+textureF)+.223*glint;
  col+=vec3(.143,.15,.17)*pow(max(0.,dot(n,normalize(vec3(.557,-.345,.727)))),34.);
  col+=luminous*vec3(.338,.276,.057)*(.38+.41*lit);
  col=mix(col,vec3(1.,.99,.84),peak*(.46+.33*lit));
  col+=node*vec3(.342,.591,.402)*nextNode;
  col+=bands*.112+edge*vec3(.119,.143,.168);
  #ifdef AXOPLASM
    float front=exp(-abs(d)*.039)*mix(.32+.72*node,1.,bare);
    float fibril=thread(theta*10.+.163*sin(u*9.+theta*6.283)+.087*haze,.047);
    float track=thread(theta*22.+.102*cos(u*21.+theta*6.283)+.026*haze,.019);
    // Pores are anchored to the exposed membrane. The selected signal
    // travels along the axon. Sodium and potassium cross it locally.
    float channel=theta*16.+.06*sin(21.*u);
    float gate=thread(channel,.106)*thread(soft*38.,.134);
    col+=vec3(.35,.25,.063)*front;
    col=mix(col,vec3(.046,.532,.683)*(.71+.52*diffuse),recovering*.773);
    col*=1.+zoom*(.181*fibril+.113*track+.19*haze);
    float axial=thread(4.3*u-1.11*leader-.074*sin(25.13*theta),.047);
    col+=vec3(.34,.32,.161)*axial*luminous*fibril;
    float exposed=mix(node,zoom,bare);
    float na=1.-step(.5,fract(.5*channel+.25));
    vec3 channelColor=mix(vec3(.656,.25,.99),vec3(.014,.724,1.),na);
    float flux=mix(state.b,state.g,na);
    col=mix(col,channelColor*(.5+.96*flux),gate*exposed*.86);
    col+=channelColor*flux*gate*exposed*.33;
  #else
    // One small Schwann-cell nucleus on the outer face of a peripheral
    // internode. Central myelin is formed by oligodendrocytes.
    float angle=theta+.38*floor(u)+.153*sin(3.2*floor(u));
    vec2 nv=vec2((fract(angle)-.5)*8.6,(fract(u)-.53)*5.82);
    float body=smoothstep(.6,.91,tube.y)*zoom*myelin;
    float nucleus=1.-smoothstep(.39,.65,length(nv));
    float cytoplasm=1.-smoothstep(.67,1.,length(nv));
    col=mix(col,vec3(.816,.463,.236)*(.65+.48*diffuse),body*cytoplasm*.38);
    col=mix(col,vec3(.29,.169,.236)*(.73+.29*nv.y+.68*glint),body*.91*nucleus);
  #endif
  gl_FragColor=vec4(col,opacity*tube.x);
}
`
