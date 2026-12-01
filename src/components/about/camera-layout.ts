// Where each rendered camera part sits, in the render's own frame (a 1200 square; the files are drawn at
// twice that), and how far it travels on screen when the camera is fully apart (dx, dy). Written by the
// render script from the Blender scene: the camera is orthographic, so each part's travel along its
// 3D direction is a straight line on screen. Layers are listed back to front.
export const CAMERA = {
  "size": 1200,
  "iris": [
    [
      464.9,
      576.8
    ],
    [
      706.4,
      712.8
    ]
  ],
  "assembled": {
    "name": "assembled",
    "x": 164.0,
    "y": 337.5,
    "w": 428.0,
    "h": 415.5
  },
  "layers": [
    {
      "name": "sensor",
      "x": 310.5,
      "y": 440.5,
      "w": 153.5,
      "h": 185.5,
      "dx": -67.1,
      "dy": 288.9
    },
    {
      "name": "body",
      "x": 164.0,
      "y": 385.5,
      "w": 428.0,
      "h": 367.5,
      "dx": 0.0,
      "dy": -0.0
    },
    {
      "name": "top",
      "x": 164.0,
      "y": 337.5,
      "w": 428.0,
      "h": 206.0,
      "dx": 0.0,
      "dy": -163.3
    },
    {
      "name": "mount",
      "x": 368.5,
      "y": 474.0,
      "w": 163.0,
      "h": 189.0,
      "dx": 67.1,
      "dy": 37.8
    },
    {
      "name": "rear_glass",
      "x": 408.5,
      "y": 518.5,
      "w": 87.0,
      "h": 102.5,
      "dx": 125.2,
      "dy": 70.5
    },
    {
      "name": "aperture_ring",
      "x": 384.5,
      "y": 487.5,
      "w": 161.0,
      "h": 178.5,
      "dx": 183.4,
      "dy": 103.2
    },
    {
      "name": "iris",
      "x": 407.0,
      "y": 508.5,
      "w": 117.0,
      "h": 137.5,
      "dx": 241.6,
      "dy": 136.0
    },
    {
      "name": "focus_ring",
      "x": 401.0,
      "y": 494.0,
      "w": 171.5,
      "h": 204.0,
      "dx": 299.7,
      "dy": 168.8
    },
    {
      "name": "mid_glass",
      "x": 440.5,
      "y": 533.5,
      "w": 95.5,
      "h": 113.0,
      "dx": 357.9,
      "dy": 201.5
    },
    {
      "name": "front_barrel",
      "x": 431.5,
      "y": 516.0,
      "w": 154.0,
      "h": 171.5,
      "dx": 416.0,
      "dy": 234.2
    },
    {
      "name": "front_glass",
      "x": 459.0,
      "y": 540.5,
      "w": 107.5,
      "h": 126.5,
      "dx": 478.6,
      "dy": 269.5
    }
  ]
} as const
