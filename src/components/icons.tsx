import React from "react";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import {
  faAlignLeft,
  faAnglesLeft,
  faArrowDown,
  faArrowLeft,
  faArrowRight,
  faBars,
  faBolt,
  faBook,
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faChevronUp,
  faCircle,
  faCircleNotch,
  faComments,
  faCopy,
  faEllipsis,
  faFileLines,
  faGripVertical,
  faImage,
  faMagnifyingGlass,
  faMessage,
  faMicrophone,
  faMicrophoneSlash,
  faMinus,
  faMoon,
  faNoteSticky,
  faPaperPlane,
  faPlus,
  faQuoteLeft,
  faRotateLeft,
  faSun,
  faTableColumns,
  faTrashCan,
  faVolumeHigh,
  faVolumeXmark,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";

/**
 * Product icon set: Font Awesome Free, solid style (CC BY 4.0 icons, MIT code).
 * Rendered as plain inline SVG so no Font Awesome CSS is needed; size with className.
 * Every component in the app imports from this file.
 */
type IconProps = React.SVGProps<SVGSVGElement> & { className?: string };

function fa(def: IconDefinition) {
  const [width, height, , , path] = def.icon;
  const paths = Array.isArray(path) ? path : [path];
  function Icon({ className = "h-5 w-5", ...rest }: IconProps) {
    return (
      <svg viewBox={`0 0 ${width} ${height}`} fill="currentColor" aria-hidden className={className} {...rest}>
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    );
  }
  Icon.displayName = def.iconName;
  return Icon;
}

export const IconText = fa(faAlignLeft);
export const IconVoice = fa(faMicrophone);
export const IconPhoto = fa(faImage);
export const IconBook = fa(faBook);
export const IconPaper = fa(faFileLines);
export const IconNotes = fa(faNoteSticky);
export const IconCite = fa(faQuoteLeft);
export const IconStream = fa(faBolt);
export const IconThread = fa(faComments);
export const IconMoon = fa(faMoon);
export const IconArrowRight = fa(faArrowRight);

// Interface icons (chat, navigation, controls)
export const IconArrowDown = fa(faArrowDown);
export const IconArrowLeft = fa(faArrowLeft);
export const IconCheck = fa(faCheck);
export const IconChevronDown = fa(faChevronDown);
export const IconChevronUp = fa(faChevronUp);
export const IconChevronLeft = fa(faChevronLeft);
export const IconChevronRight = fa(faChevronRight);
export const IconCircle = fa(faCircle);
export const IconCopy = fa(faCopy);
export const IconGrip = fa(faGripVertical);
export const IconSpinner = fa(faCircleNotch);
export const IconMenu = fa(faBars);
export const IconMessage = fa(faMessage);
export const IconVoiceOff = fa(faMicrophoneSlash);
export const IconMinus = fa(faMinus);
export const IconMore = fa(faEllipsis);
export const IconPanel = fa(faTableColumns);
export const IconPanelClose = fa(faAnglesLeft);
export const IconPlus = fa(faPlus);
export const IconRetry = fa(faRotateLeft);
export const IconSearch = fa(faMagnifyingGlass);
export const IconSend = fa(faPaperPlane);
export const IconSun = fa(faSun);
export const IconTrash = fa(faTrashCan);
export const IconVolume = fa(faVolumeHigh);
export const IconVolumeOff = fa(faVolumeXmark);
export const IconClose = fa(faXmark);
