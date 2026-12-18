import {
  Activity, BedSingle, Bone, Brain, Car, Droplets, Flame, HeartPulse, PlugZap,
  Syringe, ThermometerSun, UserX, Waves, Wind, Zap, LifeBuoy,
} from 'lucide-react';

const MAP = { Activity, BedSingle, Bone, Brain, Car, Droplets, Flame, HeartPulse, PlugZap, Syringe, ThermometerSun, UserX, Waves, Wind, Zap };

export function ProtocolIcon({ name, ...props }) {
  const Icon = MAP[name] || LifeBuoy;
  return <Icon {...props} />;
}
