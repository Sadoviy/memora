// World coordinates use millimetres. The material frequencies are stable as the camera moves.
export const vertex = `
attribute float element;
attribute vec4 shade;
attribute vec2 strand;
#ifdef RESPIRATION
attribute vec3 endNormal;
uniform float expansion;
#endif
#ifdef CONDUIT
varying vec4 tract;
#endif
#ifdef TISSUE_COLORS
attribute vec4 paint;
#endif
uniform sampler2D colors;
uniform float localLight, reveal;
varying vec3 world, normalView;
varying vec2 grain;
varying vec4 tint;
varying float ao, indexId, depth;
void main() {
  vec4 entry=texture2D(colors,vec2((mod(element,2048.)+.5)/2048.,(floor(element/2048.)+.5)/2.));
  float flags=floor(entry.a*255.+.5);
  if(flags<.5){ gl_Position=vec4(0.,0.,3.,1.); return; }
  vec2 e=shade.xy*2.-1.;
  vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));
  n.xy+=mix(vec2(1.),vec2(-1.),step(vec2(0.),e))*max(-n.z,0.);
  #ifdef WORLD_POSITIONS
  world=position;
  #else
  world=position/vec3(64.,64.,36.)+vec3(0.,0.,860.);
  #endif
  #ifdef RESPIRATION
  normalView=normalMatrix*normalize(mix(normal,endNormal,expansion));
  #elif defined(JOINT_MOTION)
  normalView=normalMatrix*normal;
  #else
  normalView=normalMatrix*normalize(n);
  #endif
  grain=strand/96.;
  #ifdef CONDUIT
  // The spare strand pair in MEM2 stores longitudinal distance, wrapped
  // angle and wall metadata. Interpolate angle across the seam on S1.
  float packedTube=mod(strand.y,65536.);
  float a=mod(packedTube,256.)*.0245436926;
  float info=floor(packedTube/256.);
  float side=floor(info/64.);
  float r=(exp2(mod(info,64.)*.125)-1.)/12.;
  tract=vec4(cos(a),sin(a),strand.x*.0625,side+r*.03125);
  #endif
  indexId=element;
  tint=vec4(entry.rgb,flags);
  float selected=mod(flags,4.)==2.?1.:0.;
  #ifdef TISSUE_COLORS
  tint.rgb=mix(paint.rgb,vec3(.39,.92,.84),.21*selected);
  #endif
  ao=mix(shade.z,shade.w,max(localLight,reveal*selected*.88));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
  #ifdef SECTION_CAP
  gl_Position.z-=.000003;
  #endif
  depth=gl_Position.z*.5+.5;
  if(reveal>.5)gl_Position.z=gl_Position.z*.5+.5-selected;
}`
export const fragment = `
uniform float kind,preview,reveal,muted,pxPerMM,layerAlpha;
#ifdef BONE_PARTS
uniform vec4 brush[12];
uniform int brushCount;
uniform vec3 facing;
uniform bool bilateral;
float boneHighlight(vec3 p,vec3 n){
  vec3 axis=facing;
  if(bilateral&&p.x<0.){p.x=-p.x;axis.x=-axis.x;}
  // Keep surface markings on the intended face of thin bones as the camera turns.
  float side=smoothstep(-.18,0.,dot(n,mat3(viewMatrix)*axis));
  float d=2.;
  vec4 prev=vec4(0.);
  for(int i=0;i<12;i++){
    if(i>=brushCount)break;
    vec4 tip=brush[i];
    if(tip.w>0.){
      vec4 nearest=tip;
      if(prev.w>0.){
        vec3 line=tip.xyz-prev.xyz;
        float t=clamp(dot(p-prev.xyz,line)/max(dot(line,line),.0001),0.,1.);
        nearest=mix(prev,tip,t);
      }
      d=min(d,distance(p,nearest.xyz)/nearest.w);
    }
    prev=tip;
  }
  return side*(1.-smoothstep(.82,1.08,d));
}
#endif
#ifdef RESPIRATION
uniform float expansion;
#endif
#ifdef CONDUIT
varying vec4 tract;
uniform float flowTime;
#endif
uniform vec3 split;
uniform vec4 section;
uniform bool identify;
varying vec3 world,normalView;
varying vec2 grain;
varying vec4 tint;
varying float ao,indexId,depth;
float hash(vec3 p){
  p=fract(p*vec3(.1031,.103,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
  vec3 b=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  vec2 h=vec2(0.,1.);
  return mix(mix(mix(hash(b),hash(b+h.yxx),f.x),mix(hash(b+h.xyx),hash(b+h.yyx),f.x),f.y),
             mix(mix(hash(b+h.xxy),hash(b+h.yxy),f.x),mix(hash(b+h.xyy),hash(b+h.yyy),f.x),f.y),f.z);
}
void main() {
  #ifndef SECTION_CAP
  if(dot(world,section.xyz)>section.w)discard;
  #endif
  float dim=muted;
  if(split.x>0.){
    dim=gl_FragCoord.x<split.x?split.y:split.z;
    if(dim<0.)discard;
  }
  if(identify) {
    float z=floor(clamp(depth,0.,1.)*65535.+.5);
    float i=floor(indexId+.5);
    gl_FragColor=vec4(mod(i,256.),floor(i/256.),mod(z,256.),floor(z/256.))/255.;
    return;
  }
  vec3 n=normalize(normalView)*(gl_FrontFacing?1.:-1.);
  float mode=mod(floor(tint.a+.5),4.);
  float tooth=step(3.5,mod(tint.a,8.));
  float occ=clamp(ao,0.,1.);
  float gloss=.038+tooth*.11;
  float specPower=20.+tooth*17.;
  vec3 base=tint.rgb;
  #ifdef BONE_PARTS
  float region=0.;
  if(mode==2.&&brushCount>0){
    region=boneHighlight(world,n);
    base=mix(base,vec3(.015,.79,.69),region);
  }
  #endif
  float detail=0.;
  float closeup=smoothstep(.35,2.4,pxPerMM);
  // The cut always faces an orthographic camera. Where the first remaining
  // tissue surface is an exit face, shade its projection on the cutting plane.
  // Exclude the open thin walls of vessels and the peripheral nerve sheaths.
  #ifdef SECTION_CAP
  bool sectionFace=true;
  #else
  bool sectionFace=!gl_FrontFacing&&tint.a<7.5&&length(section.xyz)>.5&&
                   ((kind>6.5&&kind<7.5)||(kind>9.5&&kind<10.5));
  #endif
  if(sectionFace){
    vec3 surface=world+section.xyz*(section.w-dot(world,section.xyz));
    n=vec3(0.,0.,1.);
    occ=.08;
    base=mix(base,vec3(1.,.75,.65),.23);
    gloss=.047;
    detail=(noise(surface*.31)-.5)*.11+closeup*(noise(surface*2.7)-.5)*.083;
  } else if(kind<.5) {
    if(preview<.5) {
      float m=noise(world*.078), vein=noise(world*.28);
      float micro=noise(world*2.7);
      float pore=smoothstep(.75,.95,micro);
      detail=((m-.5)*.069+(vein-.5)*.052+closeup*((micro-.5)*.044-pore*.14))*(1.-tooth*.84);
      base+=vec3(.014,.007,-.021)*(vein-.48)*(1.-tooth);
    }
  } else if(kind<1.5) {
    gloss=.105;specPower=28.;
    occ*=.84;
  } else if(kind<4.5) {
    float muscle=step(3.5,kind);
    gloss=mix(.098,.087,muscle);specPower=18.;
    occ*=mix(.78,.91,muscle);
    if(preview<.5) {
      vec2 uv=grain;
      float weave=noise(vec3(uv*.72, indexId*.103));
      float fine=noise(vec3(uv*2.65,indexId*.37));
      float broad=noise(vec3(uv*.179,world.z*.004));
      float fascia=smoothstep(.68,.92,weave);
      detail=(broad-.5)*.106+(.55+.45*closeup)*((weave-.5)*.110+(fine-.5)*.061*closeup);
      detail*=mix(.71,1.,muscle);
      base=mix(base,vec3(.98,.77,.58),fascia*muscle*.21);
      gloss*=.5+broad;
    }
  } else if(kind>6.5) {
    bool tube=kind>7.5&&kind<9.5;
    bool nerve=kind>10.5&&kind<11.5;
    gloss=tube?.18:nerve?.125:.103;
    specPower=tube?27.:nerve?24.:19.;
    occ*=tube?.65:.76;
    if(preview<.5){
      float tissue=noise(world*.105);
      float grain=noise(world*.63);
      detail=((tissue-.5)*.069+(grain-.5)*.048)*(tube?.43:1.);
      if(!tube&&closeup>.01)detail+=(noise(world*2.8)-.5)*.033*closeup;
      gloss*=.59+.69*grain;
    }
    if(tube||nerve)base*=1.+.29*(1.-closeup);
    #ifdef CONDUIT
    if(tract.w>.95){
      vec2 uv=normalize(tract.xy+vec2(.0001));
      float s=tract.z;
      float r=fract(tract.w)*32.;
      float wide=smoothstep(2.,11.,r*pxPerMM);
      float inside=step(1.91,tract.w)*(1.-step(2.94,tract.w));
      float cut=step(2.94,tract.w);
      // Fine structural bands follow the transported cross section. Noise
      // on circular coordinates leaves no stitch at +/- pi.
      if(preview<.5&&wide>.001){
        float wav=.11*sin(.49*s+uv.y*1.25)+.06*sin(.84*s+uv.x);
        vec2 turns=mat2(cos(wav),sin(wav),-sin(wav),cos(wav))*uv;
        float strands=noise(vec3(turns*(nerve?9.8:5.7),s*(nerve?.16:.34)));
        float fine=noise(vec3(turns*25.6,s*1.46));
        float spiral=noise(vec3(turns*2.35,s*3.79));
        float fiber=smoothstep(.57,.84,strands);
        float micro=smoothstep(.55,.93,fine);
        float hue=nerve?.12:.057;
        detail+=wide*((strands-.47)*hue+.047*(micro-.26)+(spiral-.46)*(nerve?.022:.051));
        base=mix(base,nerve?vec3(1.,.927,.742):vec3(1.,.731,.622),fiber*wide*(nerve?.17:.065));
        float cap=noise(vec3(turns*4.74,s*.21));
        base=mix(base,vec3(.48,.091,.085),smoothstep(.85,.96,cap)*wide*.37);
        gloss*=.88+.56*fine;
        specPower+=8.*strands;
      }
      if(tube){
        base=mix(base,base*.65+vec3(.09,.023,.028),inside);
        base=mix(base,mix(base,vec3(1.,.713,.473),.36),cut);
        occ*=1.-.41*cut;
      }else if(cut>.5){
        vec3 bundle=vec3(uv*min(r,2.)*5.4,indexId*.37);
        base=mix(base,vec3(1.,.867,.56),.46);
        detail+=wide*.29*(noise(bundle)-.5);
      }
    }
    #endif
  } else if(kind>5.5) {
    float vessel=step(7.5,indexId);
    gloss=.052+.11*vessel;specPower=22.;
    occ*=.77;
    if(preview<.5)detail=(noise(world*.39)-.5)*.045;
  } else {
    // Smooth, non-photorealistic teaching surface.
    occ*=.86;gloss=.055;specPower=13.;
  }
  vec3 key=normalize(vec3(-.57,.79,.69));
  float k=dot(n,key), f=dot(n,normalize(vec3(.86,.12,.43)));
  float wrap=max(0.,(k+.085)/1.085);
  vec3 light=vec3(.389,.385,.391)+vec3(.635,.635,.632)*wrap+vec3(.17,.21,.23)*max(0.,f);
  light+=smoothstep(.2,1.,dot(n,normalize(vec3(.52,.63,-.58))))*vec3(.38,.47,.54);
  light+=vec3(.172,.138,.105)*max(0.,dot(n,vec3(0.,-.8,.5)));
  vec3 col=base*(light+detail)*mix(vec3(1.),vec3(.188,.143,.112),pow(occ,.86));
  float edge=pow(1.-clamp(n.z,0.,1.),3.);
  col+=vec3(.109,.139,.161)*edge*(1.-occ);
  col+=gloss*pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),specPower)*(1.-occ);
  if(mode==2.)col+=vec3(.037,.082,.08)*(1.-occ*.8)+vec3(.035,.12,.12)*edge;
  else if(reveal>.5||dim>.1){
    float l=dot(col,vec3(.27,.58,.15));
    float faint=max(dim,reveal*.91);
    col=mix(col,vec3(.145,.168,.184)+l*vec3(.42,.46,.49),faint);
  }
  #ifdef CONDUIT
  if(flowTime>=0.&&kind<9.5&&tract.w>.95&&tract.w<2.94){
    float art=1.-step(8.5,kind);
    float progression=tract.z*.039-flowTime*mix(.74,1.18,art);
    float pulse=fract(flowTime*1.25-tract.z*.00113);
    float beat=pow(max(0.,cos(6.28318*(pulse-.159))),4.)*art;
    float q=fract(progression+.089*beat);
    float wave=smoothstep(.4,.945,q)*(1.-smoothstep(.92,1.,q));
    vec3 shine=mix(vec3(.972,.583,.536),vec3(.421,.774,1.),smoothstep(-.02,.04,tint.b-tint.r));
    col=mix(col,base,.16)+shine*(.09*beat+wave*(.235+.156*beat))*(.5+.5*abs(n.z));
  }
  #endif
  #ifdef RESPIRATION
  if(kind>6.5&&kind<7.5){
    float rim=pow(1.-clamp(abs(n.z),0.,1.),2.);
    float sheen=pow(max(0.,dot(n,normalize(vec3(-.25,.78,.7)))),37.);
    col+=.081*rim*vec3(.69,.86,1.)+.084*sheen;
    col+=.031*expansion*base;
  }
  if(kind>3.5&&kind<4.5)col+=vec3(.055,.016,.006)*expansion;
  #endif
  #ifdef BONE_PARTS
  col+=region*vec3(0.,.13,.12);
  #endif
  gl_FragColor=vec4(col,layerAlpha);
}`
