// Thin-lens diffusion in linear light. The radius is based on depth to each
// actual petal in the orthographic atelier, not the flower's list position.
(() => {
  'use strict';
  const T=THREE,passes=new WeakMap();
  function make(){
    const full=new T.WebGLRenderTarget(1,1);
    full.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
    const temp=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
    const quad=new T.PlaneGeometry(2,2);
    const lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const material=new T.ShaderMaterial({
      uniforms:{rgb:{value:null},depth:{value:full.depthTexture},axis:{value:new T.Vector2()},focus:{value:0},
        stepScale:{value:1},finalPass:{value:false}},
      vertexShader:`
        varying vec2 st;
        void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`
        varying vec2 st;
        uniform sampler2D rgb,depth;
        uniform float focus,stepScale;
        uniform vec2 axis;
        uniform bool finalPass;
        void main(){
          float z=texture2D(depth,st).x;
          float defocus=abs(z-focus)*stepScale;
          // Distant surfaces soften quickly. At the focal plane a small
          // diffusion kernel still smooths the transition across folded rims.
          float blur=.47+1.12*smoothstep(.3,1.65,defocus);
          if(z>.999)blur=1.03;
          vec2 gap=axis*blur;
          vec4 c=.227027*texture2D(rgb,st);
          c+=.3162162*(texture2D(rgb,st+gap*1.384615)+texture2D(rgb,st-gap*1.384615));
          c+=.07027*(texture2D(rgb,st+gap*3.230769)+texture2D(rgb,st-gap*3.230769));
          if(finalPass){
            c.rgb/=max(.0001,c.a);
            c.rgb=mix(c.rgb,vec3(.98,.83,.77),.012+.026*smoothstep(.6,1.5,defocus));
            c.rgb=pow(c.rgb,vec3(.454545))*c.a;
          }
          gl_FragColor=c;
        }`,depthTest:false,depthWrite:false,blending:T.NoBlending
    });
    const scene=new T.Scene();scene.add(new T.Mesh(quad,material));
    return {full,temp,scene,lens,u:material.uniforms};
  }
  function render(renderer,scene,camera){
    if(!renderer.capabilities.isWebGL2){renderer.render(scene,camera);return}
    if(!passes.has(renderer))passes.set(renderer,make());
    const {full,temp,scene:stage,lens,u}=passes.get(renderer);
    const w=renderer.domElement.width,h=renderer.domElement.height;
    if(full.width!==w||full.height!==h){
      full.setSize(w,h);temp.setSize(w,h);
    }
    const prev=renderer.getRenderTarget();
    const k=1/1250;
    u.focus.value=((camera.zoom>1?2200:2100)-camera.near)/(camera.far-camera.near);
    u.stepScale.value=(camera.far-camera.near)/(camera.zoom>1?160:137);
    renderer.setRenderTarget(full);renderer.render(scene,camera);
    u.rgb.value=full.texture;u.axis.value.set(k,0);u.finalPass.value=false;
    renderer.setRenderTarget(temp);renderer.render(stage,lens);
    u.rgb.value=temp.texture;u.axis.value.set(0,k);u.finalPass.value=true;
    renderer.setRenderTarget(prev);renderer.render(stage,lens);
  }
  window.crimsonFocus={render};
})();
