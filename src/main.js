import { createProgramInfo, createBufferInfoFromArrays, createTexture, resizeTexture, setBuffersAndAttributes, setUniforms, drawBufferInfo } from 'twgl.js'
import 'rvfc-polyfill'
import { fragmentShader, vertexShader } from './shaders.js'

export default class VideoDeband {
  canvas = document.createElement('canvas')
  gl
  texture
  source
  programInfo
  bufferInfo
  settings = { threshold: 88, range: 17, iterations: 4, grain: 12 }

  destroyed = false

  /**
   * @param {TexImageSource} source a video renders every frame, any other source renders once
   * @param {WebGLContextAttributes} [options]
   * @param {Partial<VideoDeband['settings']>} [settings] integer deband settings, iterations is 1 to 16
   **/
  constructor (source, options = { alpha: false, powerPreference: 'high-performance' }, settings = {}) {
    if (!source) throw new Error('Source required')
    this.source = source
    // A 0x0 canvas means that no frame is rendered yet.
    this.canvas.width = 0
    this.canvas.height = 0
    this.gl = /** @type {WebGL2RenderingContext} */(this.canvas.getContext('webgl2', options))
    if (!this.gl) throw new Error('WebGL2 not supported')
    this.texture = createTexture(this.gl, { wrap: this.gl.CLAMP_TO_EDGE, minMag: this.gl.LINEAR, auto: false })

    this.programInfo = createProgramInfo(this.gl, [vertexShader, fragmentShader])
    this.gl.useProgram(this.programInfo.program)
    this.update(settings)

    this.bufferInfo = createBufferInfoFromArrays(this.gl, {
      position: {
        numComponents: 2,
        data: [
          -1, -1,
          1, -1,
          -1, 1,
          1, 1
        ]
      },
      uv: {
        numComponents: 2,
        data: [
          0, 1,
          1, 1,
          0, 0,
          1, 0
        ]
      }
    })
    setBuffersAndAttributes(this.gl, this.programInfo, this.bufferInfo)

    const resize = (/** @type {number} */ width, /** @type {number} */ height) => {
      if (width === this.canvas.width && height === this.canvas.height) return
      this.canvas.width = width
      this.canvas.height = height

      this.canvas.style.aspectRatio = `${width} / ${height}`

      this.gl.viewport(0, 0, width, height)
      resizeTexture(this.gl, this.texture, {}, width, height)

      setUniforms(this.programInfo, { texture_size: [width, height] })
    }

    if (source instanceof HTMLVideoElement) {
      /**
       * @param {number} _
       * @param {{height: number, width: number}} metadata
       */
      const animateScene = (_, { height, width }) => {
        if (this.destroyed) return
        resize(width, height)
        this.render()

        source.requestVideoFrameCallback(animateScene)
      }

      source.requestVideoFrameCallback(animateScene)
    } else {
      // @ts-expect-error cleaner than in checks
      resize(source.naturalWidth ?? source.displayWidth ?? source.width, source.naturalHeight ?? source.displayHeight ?? source.height)
      this.render()
    }
  }

  render () {
    if (this.destroyed || !this.canvas.width) return
    this.gl.texSubImage2D(this.gl.TEXTURE_2D, 0, 0, 0, this.canvas.width, this.canvas.height, this.gl.RGBA, this.gl.UNSIGNED_BYTE, this.source)

    setUniforms(this.programInfo, { random: Math.random() })

    drawBufferInfo(this.gl, this.bufferInfo, this.gl.TRIANGLE_STRIP)
  }

  /**
   * Change the deband settings and redraw the current frame.
   * @param {Partial<VideoDeband['settings']>} settings integer deband settings, iterations is 1 to 16
   */
  update (settings) {
    this.settings = { ...this.settings, ...settings }
    setUniforms(this.programInfo, this.settings)
    this.render()
  }

  getStream () {
    return this.canvas.captureStream()
  }

  async getVideo () {
    const video = document.createElement('video')
    video.muted = true
    video.srcObject = this.getStream()
    await video.play()
    return video
  }

  [Symbol.dispose] () {
    this.destroy()
  }

  dispose () {
    this.destroy()
  }

  destroy () {
    this.destroyed = true
    this.canvas.remove()
    this.gl.deleteTexture(this.texture)
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
