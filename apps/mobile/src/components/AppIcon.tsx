import {
  Bell,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  CircleUserRound,
  Compass,
  FileText,
  HeartPulse,
  House,
  LockKeyhole,
  MapPin,
  QrCode,
  Settings2,
  ShieldAlert,
  SquarePlus,
  UserRound,
} from "lucide-react-native";

const icons = {
  home: House,
  findCare: Compass,
  bookings: CalendarDays,
  locker: LockKeyhole,
  profile: CircleUserRound,
  notifications: Bell,
  account: UserRound,
  care: SquarePlus,
  records: FileText,
  symptoms: HeartPulse,
  location: MapPin,
  healthCard: QrCode,
  emergency: ShieldAlert,
  preferences: Settings2,
  help: CircleHelp,
  chevron: ChevronRight,
} as const;

export type AppIconName = keyof typeof icons;

export function AppIcon({
  name,
  color,
  size = 20,
}: {
  name: AppIconName;
  color: string;
  size?: number;
}) {
  const Icon = icons[name];
  return <Icon aria-hidden color={color} size={size} strokeWidth={1.8} />;
}
