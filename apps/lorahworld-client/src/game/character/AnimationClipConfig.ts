
export interface AnimationKeyframe {
  time: number
  transforms: {
    [k: string]: {
      position?: [number, number, number]
      rotation?: [number, number, number]
      scale?: [number, number, number]
    }
  }
}

export interface AnimationClipConfig {
  name: string
  duration: number
  loop: boolean
  keyframes: AnimationKeyframe[]
}
