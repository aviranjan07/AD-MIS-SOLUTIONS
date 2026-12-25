// World coordinates: Y up, Z toward the camera. One interleaved triangle buffer.
function chassis() {
  const vertices = [];
  function slab(x,y,z,w,h,d,r,material,vertical=false,layer=0) {
    const bevel = Math.min(r*.45,d*.32);
    let prev;
    for (const [level,inset,ny] of [[-d/2,bevel,-1],[-d/2+bevel,0,0],[d/2-bevel,0,0],[d/2,bevel,1]]) {
      const ring = [];
      for(let corner=0;corner<4;corner++) {
        const count = w<.4 ? 2 : 7;
        for(let i=0;i<=count;i++){
          const angle = (corner+i/count)*Math.PI/2;
          const a = Math.cos(angle), b=Math.sin(angle);
          const u = (corner===0||corner===3?1:-1)*(w/2-r)+a*(r-inset);
          const v = (corner<2?1:-1)*(h/2-r)+b*(r-inset);
          const pos = vertical ? [x+u,y+v,z+level] : [x+u,y+level,z+v];
          const normal = vertical ? [a*(1-Math.abs(ny)),b*(1-Math.abs(ny)),ny] : [a*(1-Math.abs(ny)),ny,b*(1-Math.abs(ny))];
          ring.push([...pos,...normal,u/w+.5,.5-v/h,material,layer]);
        }
      }
      for(let i=0;i<ring.length;i++){
        const j=(i+1)%ring.length;
        if(prev) vertices.push(...prev[i],...ring[i],...ring[j],...prev[i],...ring[j],...prev[j]);
        if(ny) vertices.push(...ring[0],...ring[i],...ring[j]);
      }
      prev=ring;
    }
  }
  slab(0,1.32,-1.20,4,2.54,.074,.11,0,true);
  slab(0,1.32,-1.157,3.975,2.51,.014,.10,1,true);
  slab(0,1.34,-1.144,3.84,2.29,.008,.046,2,true);
  slab(0,2.53,-1.14,.035,.035,.01,.017,0,true);
  slab(0,.04,-1.16,3.4,.11,.12,.04,1);
  slab(0,0,0,4,2.55,.135,.135,0);
  slab(0,.07,-.395,3.32,1.244,.018,.055,1);
  for(let i=0;i<6;i++){
    const count=[14,14,13,13,12,7][i];
    for(let j=0;j<count;j++){
      const unit=3.28/count;
      slab((j-(count-1)/2)*unit,.09,i*.202-.9,unit-.018,.177,.035,.026,3);
    }
  }
  slab(0,.068,.728,1.5,.85,.008,.054,1);
  slab(0,.071,.728,1.48,.83,.008,.05,0);
  slab(0,.059,1.27,.72,.04,.021,.009,1);
  for(const side of [-1,1]){
    slab(side*1.84,.067,-.4,.16,1.12,.005,.03,4);
    for(let i=0;i<2;i++)slab(side*2,0,-.94+i*.32,.009,.205,.047,.004,1);
  }
  for(let i=1;i<=3;i++){
    slab(0,-.08*i,0,3.86,2.4,.065,.12,5,false,i);
    slab(0,-.08*i,0,3.875,2.415,.019,.12,6,false,i);
    slab(0,-.08*i+.035,0,3.62,2.16,.005,.08,7,false,i);
  }
  return new Float32Array(vertices);
}

function display(mode) {
  const c = document.createElement("canvas");
  c.width=1280; c.height=764;
  const g=c.getContext("2d");
  const lime="#c7ff45", ash="#b8bdc3";
  function box(x,y,w,h,color,r=0){
    g.fillStyle=color; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
  }
  function label(str,x,y,size,color="#fff"){
    g.fillStyle=color;g.font="600 "+size+"px Arial";g.fillText(str,x,y);
  }
  box(0,0,1280,764,"#101214");
  box(0,0,222,764,"#1a1c20");
  label("◈  Axis",30,65,40);
  ["Analytics","Pipeline","Workflows"].forEach((s,i)=>{
    if(i===mode)box(12,143+i*80,200,62,"#303530",10);
    label(s,32,185+i*80,29,i===mode?lime:ash);
  });
  label("DEMO",32,713,23,ash);
  label(["Sales overview","Sales pipeline","Lead routing"][mode],267,75,44);
  label("Fictional data",985,70,25,ash);
  if(mode===0){
    ["Revenue","Orders","Gross margin"].forEach((s,i)=>{
      const x=258+i*330;
      box(x,130,306,152,"#202327",16);
      label(s,x+22,180,26,ash);
      label(["₹2,88,000","144","24.2%"][i],x+22,244,43);
    });
    label("Revenue   /   7 days",268,366,30);
    const values=[22,38,26,55,36,47,64];
    for(let y=420;y<681;y+=62)box(270,y,944,1,"#43474d");
    const line = new Path2D();
    values.forEach((v,i)=>{
      const x=285+i*153,y=696-4.35*v;
      if(i)line.bezierCurveTo(x-72,696-4.35*values[i-1],x-81,y,x,y);
      else line.moveTo(x,y);
      label(["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i],x-15,732,23,ash);
      box(x-7,y-7,14,14,lime,7);
    });
    g.strokeStyle=lime;g.lineWidth=6;g.stroke(line);
    line.lineTo(1203,688);line.lineTo(285,688);
    const fill=g.createLinearGradient(0,400,0,690);
    fill.addColorStop(0,"#c7ff4599");fill.addColorStop(1,"#c7ff4500");
    g.fillStyle=fill;g.fill(line);
  } else if(mode===1){
    ["Enquiries","Discovery","Proposal"].forEach((s,i)=>{
      const x=258+i*330;label(s,x,188,32,ash);
      box(x,224,303,168,"#272a2e",12);
      label(["Orbit","Cove","Finch"][i],x+24,286,37);
      label(["Due today","Friday","Today"][i],x+24,350,28,lime);
    });
  } else {
    ["Receive enquiry","Assign owner","Schedule follow-up","Simulate notification","Update dashboard"].forEach((s,i)=>{
      box(266,140+i*114,952,92,"#222629",12);
      label("0"+(i+1)+"     "+s,300,198+i*114,32);label("✓",1112,199+i*114,38,lime);
    });
  }
  return c;
}

const vertex = `
attribute vec3 pos, normal;
attribute vec2 tex, kind;
uniform vec4 camera;
varying vec3 n,p;
varying vec2 uv,m;
void main(){
  uv=tex;m=kind;
  float a=camera.x,b=camera.y;
  mat3 spin=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a));
  mat3 tilt=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b));
  n=tilt*spin*normal;
  p=tilt*spin*(pos-vec3(0.,camera.z+kind.y*camera.w,0.));
  float w=9.-p.z;
  gl_Position=vec4(p.x*3.12,p.y*3.64,-p.z,w);
}`;
const fragment = `
precision highp float;
uniform sampler2D screen;
uniform float selected;
varying vec3 n,p;
varying vec2 uv,m;
void main(){
  vec3 N=normalize(n);
  vec3 eye=normalize(vec3(0.,0.,9.)-p);
  vec3 R=reflect(-eye,N);
  float edge=pow(1.-abs(dot(N,eye)),3.);
  float soft=pow(max(0.,dot(R,normalize(vec3(-.6,.7,.4)))),6.);
  float strip=exp(-22.*abs(R.x+.38*R.y+.24));
  float light=.22+.24*N.y+.11*N.z+.55*soft+.35*strip+.43*edge;
  float grain=fract(sin(dot(gl_FragCoord.xy,vec2(.713,37.3)))*2154.);
  vec3 col=vec3(1.,.96,.90)*(light+.024*grain+.09*sin(p.x*4.+p.y));
  if(m.x==1.)col=vec3(.036+.07*soft);
  if(m.x==2.)col=texture2D(screen,uv).rgb+vec3(.18*soft+.032*strip+.046*smoothstep(.62,.64,uv.x-.5*uv.y));
  if(m.x==3.)col=vec3(.025+.07*light+.19*step(.44,abs(uv.y-.5)));
  if(m.x==4.)col*=.45+.38*sin(uv.y*220.);
  if(m.x>=5.)col*=.55;
  if(m.x==6. && abs(selected-m.y)<.1)col=vec3(.78,1.,.28);
  if(m.x==7.)col=vec3(.075+.16*soft+.05*step(.89,fract(uv.x*40.)));
  gl_FragColor=vec4(col,1.);
}`;

export function setup(canvas) {
  const gl=canvas.getContext("webgl",{antialias:true,alpha:true});
  if(!gl)throw Error("WebGL unavailable");
  const program=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);throw Error("Shader unavailable");
  }
  gl.useProgram(program);
  const mesh=chassis(), buffer=gl.createBuffer(), texture=gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
  for(const [name,size,start] of [["pos",3,0],["normal",3,3],["tex",2,6],["kind",2,8]]){
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,40,start*4);
  }
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST);
  const camera=gl.getUniformLocation(program,"camera"), selected=gl.getUniformLocation(program,"selected");
  let current=-1;
  return {
    draw(mode,yaw,pitch,center,spacing){
      if(mode!==current){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,display(mode));
        gl.uniform1f(selected,mode+1);current=mode;
      }
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(camera,yaw,pitch,center,spacing);
      gl.drawArrays(gl.TRIANGLES,0,mesh.length/10);
    },
    dispose(){gl.deleteBuffer(buffer);gl.deleteTexture(texture);gl.deleteProgram(program)}
  };
}
