import * as Icons from 'lucide-react';
import { isEmojiIcon } from '../lib/categories.js';

export default function IconRenderer({ name, className, size = 20, style, ...props }) {
  if (isEmojiIcon(name)) {
    return (
      <span
        role="img"
        aria-hidden="true"
        className={className}
        style={{ fontSize: size, lineHeight: 1, ...style, color: undefined }}
        {...props}
      >
        {name}
      </span>
    );
  }
  const Cmp = Icons[name];
  if (!Cmp) return <Icons.Circle className={className} size={size} style={style} {...props} />;
  return <Cmp className={className} size={size} style={style} {...props} />;
}
