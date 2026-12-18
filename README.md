<h1 align="center">
	video-deband
</h1>

Automatically deband a video using a WebGL shader to get rid of those pesky compression artifacts.

## Functions:

```js
import VideoDeband from 'video-deband'

const deband = new VideoDeband(document.querySelector('video'))

document.body.append(deband.canvas)

// or if you need a video element or stream
// keep in mind these don't include audio

const vid = deband.getVideo()
vid.requestPictureInPicture()

const stream = deband.getStream()
rtcpeerconnection.addTrack(stream.getTracks()[0], stream)

// the browser clears the canvas after it presents a frame
// to read the canvas, for example for a screenshot, render the current frame first in the same task
deband.render()
ctx.drawImage(deband.canvas, 0, 0)

// later cleanup
deband.destroy()

// or
deband.dispose()

// or in typescript to clean up automatically
using deband = new VideoDeband(document.querySelector('video'))

```

In some very rare and specific configurations, the default WebGL context options could be problematic, change them like so:

```js
const deband = new VideoDeband(document.querySelector('video'), { alpha: true })
```

To change the strength of the filter, give integer deband settings as the third argument. All settings are optional:

```js
const deband = new VideoDeband(document.querySelector('video'), undefined, {
  threshold: 88, // a higher value removes more banding, but also more detail
  range: 17, // sample radius in pixels, it increases with each iteration
  iterations: 4, // 1 to 16, more steps remove more banding, but cost more performance
  grain: 12 // noise that hides the remaining banding, 0 disables it
})

// change the settings later, for example for a real-time preview
// this redraws the current frame, also when the video is paused
deband.update({ threshold: 120 })
```

The source can also be an image, a canvas, an `ImageBitmap`, `ImageData` or a `VideoFrame`. A video renders every new frame. Any other source renders once, so load it first:

```js
const deband = new VideoDeband(document.querySelector('img'))
```
