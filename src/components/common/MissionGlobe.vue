<template>
  <canvas ref="earthCanvas" width="400" height="400" aria-hidden="true"></canvas>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const earthCanvas = ref(null)
let earthScene = null
let earthCamera = null
let earthRenderer = null
let earthMesh = null
let animationId = null

const initEarth = async () => {
  const {
    Scene, PerspectiveCamera, WebGLRenderer, SphereGeometry, CanvasTexture,
    RepeatWrapping, ClampToEdgeWrapping, MeshStandardMaterial, Mesh, DoubleSide,
    MeshBasicMaterial, BackSide, AmbientLight, DirectionalLight, PointLight
  } = await import('three')
  if (!earthCanvas.value || earthRenderer || !visible) return

  const width = 400
  const height = 400

  // Scene
  earthScene = new Scene()
  earthScene.background = null

  // Camera
  earthCamera = new PerspectiveCamera(45, width / height, 0.1, 1000)
  earthCamera.position.z = 3

  // Renderer
  earthRenderer = new WebGLRenderer({
    canvas: earthCanvas.value,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  })
  earthRenderer.setSize(width, height)
  earthRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  earthRenderer.setClearColor(0x000000, 0)

  // Earth geometry - high resolution for realistic look
  const geometry = new SphereGeometry(1, 64, 64)

  // Create realistic Earth texture using canvas
  const textureCanvas = document.createElement('canvas')
  textureCanvas.width = 2048
  textureCanvas.height = 1024
  const earthCtx = textureCanvas.getContext('2d')

  // Base ocean color
  const oceanGradient = earthCtx.createLinearGradient(0, 0, textureCanvas.width, textureCanvas.height)
  oceanGradient.addColorStop(0, '#1e3a8a')
  oceanGradient.addColorStop(0.3, '#2563eb')
  oceanGradient.addColorStop(0.5, '#3b82f6')
  oceanGradient.addColorStop(0.7, '#2563eb')
  oceanGradient.addColorStop(1, '#1e3a8a')
  earthCtx.fillStyle = oceanGradient
  earthCtx.fillRect(0, 0, textureCanvas.width, textureCanvas.height)

  // Add ocean depth variation
  earthCtx.globalAlpha = 0.3
  for (let i = 0; i < 100; i++) {
    const x = Math.random() * textureCanvas.width
    const y = Math.random() * textureCanvas.height
    const radius = 50 + Math.random() * 150
    const gradient = earthCtx.createRadialGradient(x, y, 0, x, y, radius)
    gradient.addColorStop(0, 'rgba(30, 58, 138, 0.8)')
    gradient.addColorStop(1, 'rgba(37, 99, 235, 0)')
    earthCtx.fillStyle = gradient
    earthCtx.beginPath()
    earthCtx.arc(x, y, radius, 0, Math.PI * 2)
    earthCtx.fill()
  }
  earthCtx.globalAlpha = 1.0

  // Draw continents with realistic shapes
  const drawContinent = (x, y, width, height, color) => {
    earthCtx.fillStyle = color
    earthCtx.beginPath()
    earthCtx.ellipse(x, y, width, height, 0, 0, Math.PI * 2)
    earthCtx.fill()

    // Add texture to continent
    earthCtx.fillStyle = 'rgba(0, 0, 0, 0.1)'
    for (let i = 0; i < 20; i++) {
      const px = x + (Math.random() - 0.5) * width * 1.5
      const py = y + (Math.random() - 0.5) * height * 1.5
      if (Math.pow((px - x) / width, 2) + Math.pow((py - y) / height, 2) < 1) {
        earthCtx.fillRect(px, py, 2, 2)
      }
    }
  }

  // North America
  drawContinent(textureCanvas.width * 0.25, textureCanvas.height * 0.35, textureCanvas.width * 0.15, textureCanvas.height * 0.25, '#2d5016')
  // South America
  drawContinent(textureCanvas.width * 0.28, textureCanvas.height * 0.65, textureCanvas.width * 0.08, textureCanvas.height * 0.2, '#1a3d0a')
  // Europe/Africa
  drawContinent(textureCanvas.width * 0.5, textureCanvas.height * 0.5, textureCanvas.width * 0.12, textureCanvas.height * 0.35, '#2d5016')
  // Asia
  drawContinent(textureCanvas.width * 0.7, textureCanvas.height * 0.4, textureCanvas.width * 0.2, textureCanvas.height * 0.3, '#1a3d0a')
  // Australia
  drawContinent(textureCanvas.width * 0.75, textureCanvas.height * 0.7, textureCanvas.width * 0.06, textureCanvas.height * 0.08, '#2d5016')

  const earthTexture = new CanvasTexture(textureCanvas)
  earthTexture.wrapS = RepeatWrapping
  earthTexture.wrapT = ClampToEdgeWrapping

  // Create normal map for depth effect
  const normalCanvas = document.createElement('canvas')
  normalCanvas.width = 1024
  normalCanvas.height = 512
  const normalCtx = normalCanvas.getContext('2d')
  normalCtx.fillStyle = '#8080ff' // Base normal color (neutral)
  normalCtx.fillRect(0, 0, normalCanvas.width, normalCanvas.height)

  // Add variation for continents (slightly raised)
  normalCtx.fillStyle = '#8180ff'
  normalCtx.beginPath()
  normalCtx.ellipse(normalCanvas.width * 0.25, normalCanvas.height * 0.35, normalCanvas.width * 0.15, normalCanvas.height * 0.25, 0, 0, Math.PI * 2)
  normalCtx.fill()
  normalCtx.beginPath()
  normalCtx.ellipse(normalCanvas.width * 0.28, normalCanvas.height * 0.65, normalCanvas.width * 0.08, normalCanvas.height * 0.2, 0, 0, Math.PI * 2)
  normalCtx.fill()
  normalCtx.beginPath()
  normalCtx.ellipse(normalCanvas.width * 0.5, normalCanvas.height * 0.5, normalCanvas.width * 0.12, normalCanvas.height * 0.35, 0, 0, Math.PI * 2)
  normalCtx.fill()
  normalCtx.beginPath()
  normalCtx.ellipse(normalCanvas.width * 0.7, normalCanvas.height * 0.4, normalCanvas.width * 0.2, normalCanvas.height * 0.3, 0, 0, Math.PI * 2)
  normalCtx.fill()
  normalCtx.beginPath()
  normalCtx.ellipse(normalCanvas.width * 0.75, normalCanvas.height * 0.7, normalCanvas.width * 0.06, normalCanvas.height * 0.08, 0, 0, Math.PI * 2)
  normalCtx.fill()

  const normalTexture = new CanvasTexture(normalCanvas)
  normalTexture.wrapS = RepeatWrapping
  normalTexture.wrapT = ClampToEdgeWrapping

  // Create Earth material with texture and normal map
  const earthMaterial = new MeshStandardMaterial({
    map: earthTexture,
    normalMap: normalTexture,
    roughness: 0.8,
    metalness: 0.1,
    emissive: 0x000011,
    emissiveIntensity: 0.05
  })

  earthMesh = new Mesh(geometry, earthMaterial)
  earthScene.add(earthMesh)

  // Add clouds layer with procedural texture
  const cloudsGeometry = new SphereGeometry(1.01, 64, 64)
  const cloudsCanvas = document.createElement('canvas')
  cloudsCanvas.width = 1024
  cloudsCanvas.height = 512
  const cloudsCtx = cloudsCanvas.getContext('2d')

  // Create cloud pattern
  cloudsCtx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  for (let i = 0; i < 50; i++) {
    const x = Math.random() * cloudsCanvas.width
    const y = Math.random() * cloudsCanvas.height
    const radius = 20 + Math.random() * 40
    cloudsCtx.beginPath()
    cloudsCtx.arc(x, y, radius, 0, Math.PI * 2)
    cloudsCtx.fill()
  }

  const cloudsTexture = new CanvasTexture(cloudsCanvas)
  cloudsTexture.wrapS = RepeatWrapping
  cloudsTexture.wrapT = RepeatWrapping

  const cloudsMaterial = new MeshStandardMaterial({
    map: cloudsTexture,
    transparent: true,
    opacity: 0.5,
    alphaMap: cloudsTexture,
    side: DoubleSide,
    depthWrite: false,
    roughness: 1.0,
    metalness: 0.0
  })
  const clouds = new Mesh(cloudsGeometry, cloudsMaterial)
  earthScene.add(clouds)

  // Add atmosphere glow effect
  const atmosphereGeometry = new SphereGeometry(1.05, 32, 32)
  const atmosphereMaterial = new MeshBasicMaterial({
    color: 0x4a90e2,
    transparent: true,
    opacity: 0.2,
    side: BackSide
  })
  const atmosphere = new Mesh(atmosphereGeometry, atmosphereMaterial)
  earthScene.add(atmosphere)

  // Enhanced lighting setup
  const ambientLight = new AmbientLight(0xffffff, 0.5)
  earthScene.add(ambientLight)

  // Main sun light (simulating sunlight)
  const sunLight = new DirectionalLight(0xffffff, 1.5)
  sunLight.position.set(5, 3, 5)
  sunLight.castShadow = false
  earthScene.add(sunLight)

  // Fill light for better visibility
  const fillLight = new DirectionalLight(0xffffff, 0.4)
  fillLight.position.set(-3, -2, -2)
  earthScene.add(fillLight)

  // Point light for specular highlights
  const pointLight = new PointLight(0xffffff, 0.6)
  pointLight.position.set(2, 2, 2)
  earthScene.add(pointLight)

  // Store clouds for animation
  let cloudsMesh = clouds

  // Animation with smooth rotation
  let rotationSpeed = 0.003
  const animate = () => {
    if (earthMesh) {
      earthMesh.rotation.y += rotationSpeed
      if (cloudsMesh) {
        cloudsMesh.rotation.y += rotationSpeed * 1.1
      }
    }
    earthRenderer.render(earthScene, earthCamera)
    animationId = requestAnimationFrame(animate)
  }
  animate()

}

const cleanupEarth = () => {
  if (animationId) {
    cancelAnimationFrame(animationId)
    animationId = null
  }
  if (earthRenderer) {
    earthRenderer.dispose()
  }
  // Clean up all scene objects
  if (earthScene) {
    earthScene.traverse((object) => {
      if (object.geometry) object.geometry.dispose()
      if (object.material) {
        object.material.map?.dispose()
        object.material.normalMap?.dispose()
        if (Array.isArray(object.material)) {
          object.material.forEach(mat => mat.dispose())
        } else {
          object.material.dispose()
        }
      }
    })
  }
  earthScene = null
  earthCamera = null
  earthRenderer = null
  earthMesh = null
}


let observer
let visible = false
onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !earthCanvas.value.getContext('webgl2', { alpha: true, antialias: true })) {
    earthCanvas.value.hidden = true
    return
  }
  observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) {
      initEarth()
    } else {
      cleanupEarth()
    }
  })
  observer.observe(earthCanvas.value)
})

onUnmounted(() => {
  observer?.disconnect()
  cleanupEarth()
})
</script>

<style scoped>
canvas { width: min(100%, 320px) !important; height: auto !important; }
</style>
