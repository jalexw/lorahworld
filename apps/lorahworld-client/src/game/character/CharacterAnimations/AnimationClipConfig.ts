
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

export interface AnimationClipConfig<TName extends string = string> {
  id: TName;
  label: string;
  duration: number;
  loop: boolean;
  keyframes: AnimationKeyframe[]
}

export type AnimationClipConfigLoader<TName extends string = string> = () => Promise<AnimationClipConfig<TName>>;
