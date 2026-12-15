// Minimal physics-only stand-in for the original menu/timer class (GPL-2.0).
export class TimerOrMotoPartOrMenuElem {
  xF16 = 0
  yF16 = 0
  angleF16 = 0
  velocityXF16 = 0
  velocityYF16 = 0
  angularVelocityF16 = 0
  forceXF16 = 0
  forceYF16 = 0
  torqueF16 = 0
  timerNo = 0
  micro: unknown = null
  resetState(): void {
    this.xF16 = 0
    this.yF16 = 0
    this.angleF16 = 0
    this.velocityXF16 = 0
    this.velocityYF16 = 0
    this.angularVelocityF16 = 0
    this.forceXF16 = 0
    this.forceYF16 = 0
    this.torqueF16 = 0
  }
}
