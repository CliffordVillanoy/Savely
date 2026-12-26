import { SvgXml } from 'react-native-svg';
import { useColors } from './theme';

// docs/design/app-icon/foreground.svg, with the dark part in the text color.
const MARK =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><path fill="#2ea66c" d="M36.281 29.481H58.961V37.277H32.383V33.379A3.898 3.898 0 0 1 36.281 29.481Z"/><path fill="#f2b705" d="M61.796 29.481H71.719A3.898 3.898 0 0 1 75.617 33.379V37.277H61.796ZM70.124 53.224A4.075 4.075 0 0 1 78.275 53.224A4.075 4.075 0 0 1 70.124 53.224Z"/><path fill="currentColor" d="M37.699 40.821H70.301A9.922 9.922 0 0 1 79.348 46.668H73.491A6.556 6.556 0 0 0 67.58 50.389H45.849A2.835 2.835 0 0 0 45.849 56.059H67.58A6.556 6.556 0 0 0 73.491 59.78H80.224V68.462A9.922 9.922 0 0 1 70.301 78.384H37.699A9.922 9.922 0 0 1 27.783 68.816H62.151A2.835 2.835 0 0 0 62.151 63.146H27.776V50.743A9.922 9.922 0 0 1 37.699 40.821Z"/></svg>';

/** The mark from the launch screen. */
export const Mark = ({ size }: { size: number | '100%' }) => (
  <SvgXml xml={MARK} width={size} height={size} color={useColors().ink} />
);

/** The closed lock on the PIN screens, with its keyhole in the color of the page. */
export function Padlock() {
  const { ink, bg } = useColors();
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="22 20 64 70"><path fill="none" stroke="currentColor" stroke-width="7.8" d="M40 51V41.5A14 14 0 0 1 68 41.5V51"/><rect x="28" y="47" width="52" height="38" rx="10" fill="currentColor"/><circle cx="54" cy="62.5" r="4.6" fill="${bg}"/><path stroke="${bg}" stroke-width="3.6" stroke-linecap="round" d="M54 63V72"/></svg>`;
  return <SvgXml xml={xml} width={112} height={124} color={ink} />;
}
