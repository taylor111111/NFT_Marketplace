import * as THREE from 'three';

import { TWEEN } from 'three/examples/jsm/libs/tween.module.min.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';

class ImageStage {
  /**
   * 面试讲解关键词：
   * 1. scene / camera / renderer 是 Three.js 最基础的三件套
   * 2. 这里用 CSS3DRenderer + CSS3DObject，把 DOM 元素放进 3D 场景
   * 3. position / rotation 描述对象在空间里的位姿
   * 4. 通过相对索引 + 取模运算，计算每个元素的目标槽位
   * 5. 通过 tween + easing 实现平滑过渡动画
   * 6. 通过 requestAnimationFrame + dispose 管理动画循环和生命周期
   */
  camera;
  scene;
  renderer;
  //controls;
  mount;
  objects = [];
  imgObj = [];
  imgRotation = -0.23356108369490713;

  operationPanel;
  rafId = null;

  setImgObj = (imgObj) => {
    this.imgObj = imgObj;
  }

  setMount = (mount) => {
    this.mount = mount;
  }

  setOperationPanel = (operationPanel) => {
    this.operationPanel = operationPanel;
  }

  /**
   * 这里把 operationPanel 也包装成 CSS3DObject。
   * 可以讲：CSS3DObject 的作用是把原本的 DOM 元素放入 3D 场景统一管理。
   * 这类方案很适合前端展示型场景，因为图片、卡片、按钮本身就是 DOM，
   * 不需要一上来就用 WebGL mesh。
   */
  setPanelPosition = () => {
    if (!this.operationPanel || !this.scene) return;

    const objectCSS = new CSS3DObject( this.operationPanel );
    objectCSS.position.x = 0;
    objectCSS.position.y = -219;
    objectCSS.position.z = 2000;
    objectCSS.rotation.copy(new THREE.Euler(0, 0, 0));

    this.scene.add( objectCSS );
  }

  /**
   * transform 的核心是“初始态 -> 目标态”的补间动画。
   * 可以讲：
   * - buildList 里先给每个元素一个随机的初始位姿（position + rotation）
   * - scrollExe / createPosition 再算出目标位姿
   * - 这里通过 TWEEN 在一定时长内，把对象平滑过渡到目标状态
   *
   * 这里的位置和旋转分开 tween，视觉上会更自然。
   * easing 用的是 Exponential.InOut，开始和结束更柔和，中间更快。
   */
  transform = ( targets, duration ) => {

    TWEEN.removeAll();

    for ( let i = 0; i < this.objects.length; i ++ ) {

      const object = this.objects[ i ];
      const target = targets[ i ];

      if (!object || !target) continue;

      new TWEEN.Tween( object.position )
        .to( { x: target.position.x, y: target.position.y, z: target.position.z }, Math.random() * duration + duration )
        .easing( TWEEN.Easing.Exponential.InOut )
        .start();

      new TWEEN.Tween( object.rotation )
        .to( { x: target.rotation.x, y: target.rotation.y, z: target.rotation.z }, Math.random() * duration + duration )
        .easing( TWEEN.Easing.Exponential.InOut )
        .start();

    }

    new TWEEN.Tween( this )
      .to( {}, duration * 2 )
      .onUpdate( this.render )
      .start();
  }

  /**
   * render 负责把 scene + camera 的结果真正绘制出来。
   * renderer 可以理解成“怎么把 3D 场景渲染到页面上”的执行者。
   */
  render = () => {
    if (!this.renderer || !this.scene || !this.camera) return;
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * requestAnimationFrame 构成渲染循环（render loop）。
   * 每一帧里：
   * 1. 更新 tween
   * 2. 重新 render
   *
   * 可以讲：可视化 / 动画场景通常都需要一个 render loop，
   * requestAnimationFrame 比 setInterval 更适合浏览器动画刷新。
   */
  animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    TWEEN.update();
    this.render();
  }

  /**
   * resize 时不能只改 renderer 的尺寸，
   * 还要同步更新 camera.aspect 和 projectionMatrix，
   * 否则画面可能被拉伸，或者透视关系不对。
   */
  onWindowResize = () => {
    if (!this.camera || !this.renderer) return;

    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize( window.innerWidth, window.innerHeight );

    this.render();

  }

  /**
   * buildList 做的是“构建初始态”：
   * - 把每个 DOM 元素包装成 CSS3DObject
   * - 随机撒到 3D 空间中
   * - 给一个随机 rotation
   *
   * 面试里可以讲成：我先制造一个“从无序到有序”的起始状态，
   * 后面再通过 transform 把它们收拢到目标布局。
   */
  buildList = () => {
    const objects = [];

    for ( let i = 0; i < this.imgObj.length; i++ ) {

      const element = this.imgObj[i];

      const objectCSS = new CSS3DObject( element );
      objectCSS.position.x = Math.random() * 4000 - 2000;
      objectCSS.position.y = Math.random() * 4000 - 2000;
      objectCSS.position.z = Math.random() * 4000 - 2000;
      objectCSS.rotation.copy(new THREE.Euler(Math.random(), Math.random(), Math.random()));

      this.scene.add( objectCSS );

      objects.push( objectCSS );

      //
    }
    this.objects = objects;
  }

  /**
   * createPosition 用来描述“目标位姿”。
   * 这里返回的是一个 Object3D，主要拿它做 position / rotation 的容器。
   *
   * 可以讲：Object3D 在这里不负责真正显示内容，
   * 只是作为目标状态（target pose）的载体。
   */
  createPosition = (isFirst, p) => {
    // 位姿 = position（位置） + rotation（旋转）
    const object = new THREE.Object3D();
    object.position.x = p * 500;
    object.position.y = 0;
    if(isFirst) {
      object.rotation.y = 0 - this.imgRotation;
      object.position.z = 1000;
      object.position.x = -100;
    } else {
      object.rotation.y = this.imgRotation;
    }
    return object;
  }

  /******************************
    i:   0      1      2       3
    p:   2      3      first   1
   ************************* * */
  /**
   * scrollExe 的核心是“相对索引重排”。
   * first 表示当前激活项。
   *
   * 公式：p = (i + len - first) % len
   * 含义：
   * - 不真的改原数组顺序
   * - 只通过取模运算，把每个元素映射到新的相对槽位
   * - 这样很适合轮播 / 环形展示 / 中心聚焦这类布局
   */
  scrollExe(first) {
    // p = (i + len - first) % len
    const target = [];
    for(let i = 0; i < this.imgObj.length; i++ ) {
      // 通过取模运算做循环位移，算出当前元素应该落到哪个槽位
      const p = (i + this.imgObj.length - first) % this.imgObj.length;
      target.push( this.createPosition(i === first, p) );
    }
    this.transform( target, 2000 );

  }

  /**
   * camera 决定“从什么视角看这个场景”。
   * 这里用的是 PerspectiveCamera（透视相机），
   * 远处看起来更小，更符合人眼观察空间的方式。
   *
   * 参数可简单讲：
   * - 40: FOV，视野角度
   * - window.innerWidth / window.innerHeight: aspect，宽高比
   * - 1 / 10000: 近裁剪面 / 远裁剪面
   */
  setCamera = () => {
    this.camera = new THREE.PerspectiveCamera( 40, window.innerWidth / window.innerHeight, 1, 10000 );
    this.camera.position.z = 3000;
  }

  /**
   * scene 可以理解成整个 3D 世界的容器。
   * 所有需要展示的对象，最后都会加到 scene 里统一管理。
   */
  setScene = () => {
    this.scene = new THREE.Scene();
  }

  /**
   * renderer 负责把 scene + camera 的结果输出到页面。
   * 这里选的是 CSS3DRenderer，不是直接渲染 WebGL mesh，
   * 而是让 DOM 元素参与 3D 空间排布。
   */
  setRenderer = () => {
    this.renderer = new CSS3DRenderer();
    this.renderer.setSize( window.innerWidth, window.innerHeight );
    if (this.mount) {
      while (this.mount.firstChild) {
        this.mount.removeChild(this.mount.firstChild);
      }

      this.mount.appendChild( this.renderer.domElement );
    }
  }

  /**
   * dispose 对应生命周期清理。
   * 可以讲：展示型场景不能只关注效果，还要考虑回收。
   *
   * 这里做了几件事：
   * - cancelAnimationFrame：停止 render loop
   * - removeEventListener：移除全局监听
   * - TWEEN.removeAll：清掉补间动画
   * - 清空 scene children
   * - 清理 mount 里的 DOM
   *
   * 这样在组件卸载 / 重复初始化时，不容易留下脏状态或内存泄漏。
   */
  dispose = () => {
    // 1. 停止动画帧
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    // 2. 移除全局监听
    window.removeEventListener('resize', this.onWindowResize);

    // 3. 停掉所有 tween
    TWEEN.removeAll();

    // 4. 清空 scene 里的对象
    if (this.scene) {
      while (this.scene.children.length > 0) {
        this.scene.remove(this.scene.children[0]);
      }
    }

    // 5. 清掉挂载点里的 renderer DOM
    if (this.mount) {
      while (this.mount.firstChild) {
        this.mount.removeChild(this.mount.firstChild);
      }
    }

    // 6. 清空实例上的引用
    this.objects = [];
    this.renderer = null;
    this.scene = null;
    this.camera = null;
  }


  /**
   * init 是完整初始化流程：
   * 1. 先 dispose，保证重复初始化时也干净
   * 2. 创建 camera / scene
   * 3. 构建初始对象列表
   * 4. 挂载 renderer
   * 5. 补充 panel
   * 6. 监听 resize
   * 7. 启动动画循环
   */
  init = () => {
    this.dispose();

    this.setCamera();
    this.setScene();
    this.buildList();
    this.setRenderer();
    this.setPanelPosition();

    window.addEventListener('resize', this.onWindowResize);

    this.animate();
  }
}

export default ImageStage;
