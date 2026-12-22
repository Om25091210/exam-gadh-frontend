import { Briefcase, GraduationCap, Landmark, Map, Shield, Train, Wheat, type LucideIcon } from 'lucide-react-native';

/** An icon and colour pair for an exam, picked from its name so a newly added exam still looks right with no extra setup. */
const PALETTE: Array<[string, string]> = [['#8A76FF', '#4A2FD1'], ['#5EEAD4', '#0B9D89'], ['#FF9DB0', '#E5486C'], ['#FFD36B', '#E8A317'], ['#7DD3F5', '#1E88C9']];

export function examVisual(e: { id: string; nameEn: string; shortEn?: string }, index = 0): { Icon: LucideIcon; from: string; to: string } {
  const name = `${e.nameEn} ${e.shortEn ?? ''}`.toLowerCase();
  const Icon: LucideIcon = /police|\bsi\b|constable|sub.?inspector|forest guard|army|defen/.test(name) ? Shield
    : /vyapam|vyavsayik|professional|vyavasayik|\bpeb\b/.test(name) ? Briefcase
    : /patwari|revenue|land/.test(name) ? Map
    : /railway|rrb|metro/.test(name) ? Train
    : /food|nagrik|agri|mandi|inspector/.test(name) ? Wheat
    : /psc|public service|commission|upsc|civil/.test(name) ? Landmark
    : GraduationCap;
  const [from, to] = PALETTE[index % PALETTE.length];
  return { Icon, from, to };
}
