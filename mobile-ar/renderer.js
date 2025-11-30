// renderer.js - Three.js 3D Renderer for AR

const Renderer = {
  scene: null,
  camera: null,
  renderer: null,
  model: null,
  isReady: false,

  init(canvas) {
    // Scene
    this.scene = new THREE.Scene()

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      45,
      canvas.width / canvas.height,
      0.1,
      1000
    )
    this.camera.position.z = 5

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    })
    this.renderer.setSize(canvas.width, canvas.height)
    this.renderer.setClearColor(0x000000, 0)

    // Lights
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.6))

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8)
    dirLight.position.set(5, 10, 7)
    this.scene.add(dirLight)

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.4)
    fillLight.position.set(-5, -5, 5)
    this.scene.add(fillLight)

    this.isReady = true
  },

  async loadModel(url) {
    return new Promise((resolve, reject) => {
      const loader = new THREE.GLTFLoader()

      loader.load(
        url,
        (gltf) => {
          this.model = gltf.scene

          // Center model
          const box = new THREE.Box3().setFromObject(this.model)
          const center = box.getCenter(new THREE.Vector3())
          this.model.position.sub(center)

          // Normalize scale
          const size = box.getSize(new THREE.Vector3())
          const maxDim = Math.max(size.x, size.y, size.z)
          this.model.scale.setScalar(1 / maxDim)

          this.model.visible = false
          this.scene.add(this.model)

          resolve(this.model)
        },
        null,
        reject
      )
    })
  },

  update(corners, canvasWidth, canvasHeight) {
    if (!this.model || !corners || corners.length < 4) {
      if (this.model) this.model.visible = false
      return
    }

    this.model.visible = true

    // Calculate center
    const centerX =
      (corners[0].x + corners[1].x + corners[2].x + corners[3].x) / 4
    const centerY =
      (corners[0].y + corners[1].y + corners[2].y + corners[3].y) / 4

    // NDC coordinates
    const ndcX = (centerX / canvasWidth) * 2 - 1
    const ndcY = -((centerY / canvasHeight) * 2 - 1)

    // World position
    const distance = 3
    const vFov = this.camera.fov * (Math.PI / 180)
    const visibleHeight = 2 * distance * Math.tan(vFov / 2)
    const visibleWidth = visibleHeight * this.camera.aspect

    this.model.position.set(
      ndcX * (visibleWidth / 2),
      ndcY * (visibleHeight / 2),
      -distance
    )

    // Calculate box size from corners
    const width = Math.hypot(
      corners[1].x - corners[0].x,
      corners[1].y - corners[0].y
    )
    const height = Math.hypot(
      corners[3].x - corners[0].x,
      corners[3].y - corners[0].y
    )
    const boxSize = Math.min(width, height)

    // Scale based on detected box size
    const boxWorldSize = (boxSize / canvasHeight) * visibleHeight
    this.model.scale.setScalar(boxWorldSize * 0.8)

    // Rotation
    const angle = Math.atan2(
      corners[1].y - corners[0].y,
      corners[1].x - corners[0].x
    )
    this.model.rotation.set(Math.PI / 2, 0, -angle)
  },

  render() {
    if (!this.isReady) return
    this.renderer.render(this.scene, this.camera)
  },

  clear() {
    if (this.renderer) {
      this.renderer.autoClear = false
      this.renderer.clearColor()
      this.renderer.clearDepth()
    }
  },

  setVisible(visible) {
    if (this.model) this.model.visible = visible
  },

  dispose() {
    if (this.model) this.scene.remove(this.model)
    if (this.renderer) this.renderer.dispose()
    this.isReady = false
  },
}
