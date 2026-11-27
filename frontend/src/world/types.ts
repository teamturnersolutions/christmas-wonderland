import { createContext, useContext, type MutableRefObject } from 'react'

export interface AtmosphereParams {
  snowfall_intensity: number
  snow_particle_size: number
  wind_intensity: number
  fog_density: number
  lighting_intensity: number
  time_of_day: number
  northern_lights: boolean
  christmas_lights: number
  ambient_audio: boolean
  background_music: boolean
}

export const DEFAULT_ATMOSPHERE: AtmosphereParams = {
  snowfall_intensity: 0.5, snow_particle_size: 1, wind_intensity: 0.2, fog_density: 0.3, lighting_intensity: 1,
  time_of_day: 19, northern_lights: false, christmas_lights: 1, ambient_audio: false, background_music: false,
}

/** Live values read inside useFrame by decorative animations (avoids React re-renders). */
export interface LiveEnv {
  activity: number
  wind: number
  speed: number
}

export const EnvContext = createContext<MutableRefObject<LiveEnv>>({ current: { activity: 0.5, wind: 0.2, speed: 1 } })
export const useEnv = () => useContext(EnvContext)
