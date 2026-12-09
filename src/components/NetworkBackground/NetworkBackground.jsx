import { useEffect, useRef } from 'react'
import styles from './NetworkBackground.module.css'

const CONNECTION_DISTANCE = 150
const MAX_PARTICLES = 84

export default function NetworkBackground() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')

    if (!canvas || !context || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    let width = 0
    let height = 0
    let particles = []
    let animationFrame = 0
    let lastFrameTime = 0
    let pointerX = -1000
    let pointerY = -1000
    let accent = ''
    let lineOpacity = 0.32
    let particleOpacity = 0.82

    const updateTheme = () => {
      const root = document.documentElement
      const isLight = root.getAttribute('data-theme') === 'light'

      accent = getComputedStyle(root).getPropertyValue('--accent').trim()
      lineOpacity = isLight ? 0.34 : 0.32
      particleOpacity = isLight ? 0.8 : 0.82
    }

    const trackPointer = (event) => {
      if (event.pointerType === 'touch') return

      pointerX = event.clientX
      pointerY = event.clientY
    }

    const clearPointer = () => {
      pointerX = -1000
      pointerY = -1000
    }

    const resize = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

      const count = Math.min(
        MAX_PARTICLES,
        Math.max(22, Math.round((width * height) / 26000)),
      )

      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        radius: 0.8 + Math.random() * 0.8,
      }))
    }

    const draw = (time) => {
      animationFrame = window.requestAnimationFrame(draw)

      const frameScale = lastFrameTime
        ? Math.min((time - lastFrameTime) / 16.67, 2)
        : 1
      lastFrameTime = time
      context.clearRect(0, 0, width, height)

      for (const particle of particles) {
        particle.x += particle.vx * frameScale
        particle.y += particle.vy * frameScale

        const pointerDistance = Math.hypot(
          particle.x - pointerX,
          particle.y - pointerY,
        )

        if (pointerDistance > 0 && pointerDistance < CONNECTION_DISTANCE) {
          const influence =
            (1 - pointerDistance / CONNECTION_DISTANCE) * 0.45 * frameScale
          particle.x +=
            ((particle.x - pointerX) / pointerDistance) * influence
          particle.y +=
            ((particle.y - pointerY) / pointerDistance) * influence
        }

        if (particle.x < 0 || particle.x > width) particle.vx *= -1
        if (particle.y < 0 || particle.y > height) particle.vy *= -1
      }

      context.strokeStyle = accent
      for (let i = 0; i < particles.length; i += 1) {
        for (let j = i + 1; j < particles.length; j += 1) {
          const first = particles[i]
          const second = particles[j]
          const distance = Math.hypot(first.x - second.x, first.y - second.y)

          if (distance < CONNECTION_DISTANCE) {
            context.globalAlpha =
              lineOpacity * (1 - distance / CONNECTION_DISTANCE)
            context.beginPath()
            context.moveTo(first.x, first.y)
            context.lineTo(second.x, second.y)
            context.stroke()
          }
        }
      }

      context.fillStyle = accent
      for (const particle of particles) {
        context.globalAlpha = particleOpacity
        context.beginPath()
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2)
        context.fill()
      }

      context.globalAlpha = 1
    }

    const themeObserver = new MutationObserver(() => {
      updateTheme()
    })

    updateTheme()
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
    resize()
    animationFrame = window.requestAnimationFrame(draw)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', trackPointer)
    document.addEventListener('mouseleave', clearPointer)

    return () => {
      window.cancelAnimationFrame(animationFrame)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', trackPointer)
      document.removeEventListener('mouseleave', clearPointer)
      themeObserver.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
}
