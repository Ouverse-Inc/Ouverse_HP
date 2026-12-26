import { useEffect, useRef, useState, type Ref } from 'react';
import './field.css';

interface Props {
  /** 今引いている言葉 */
  text: string;
  input: Ref<HTMLInputElement>;
  /** 打つたびに呼ぶ */
  onSearch(text: string): void;
  /** 変換の途中。当たるときだけ替える（当たらない間は、前の結果を残す） */
  onDraft(text: string): void;
  /** 欄を押した。Tab で通っただけでは呼ばない（下の業種の一覧へ進めなくなる） */
  onEnter(): void;
  /** ↓ か Enter。結果の 1 行目へ移る */
  onDown(): void;
}
const NAME = '困りごと・業種・業務で探す';

/** 探す欄。最初の JS に入る。結果と札の一覧は Lists.tsx（後から読む） */
export function Field({ text, input, onSearch, onDraft, onEnter, onDown }: Props) {
  const [typed, setTyped] = useState(text), composing = useRef(false), box = useRef<HTMLFormElement>(null);
  // 札を押したとき・消したときは、欄の字を合わせる。変換の途中の字には触らない
  useEffect(() => { if (!composing.current) setTyped(text); }, [text]);
  return (
    <form ref={box} className="dxm-seek dxm-io" data-in="sky find" role="search" onSubmit={(e) => { e.preventDefault(); onDown(); }}>
      <label>
        <Glass />
        <input ref={input} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label={NAME} placeholder={NAME} value={typed}
          onClick={onEnter}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={(e) => { composing.current = false; onSearch(e.currentTarget.value); }}
          onChange={(e) => {
            const v = e.target.value;
            setTyped(v);
            // 打ちかけの英字（「てg」の g）を除いて引く
            if (composing.current) onDraft(v.replace(/[a-zａ-ｚ]+$/i, '')); else onSearch(v);
          }}
          onKeyDown={(e) => { if (e.key === 'ArrowDown' && !e.nativeEvent.isComposing) { e.preventDefault(); onDown(); } }} />
      </label>
      {typed && <button type="button" aria-label="入れた言葉を消す" onClick={() => { setTyped(''); onSearch(''); box.current?.querySelector('input')?.focus(); }}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg></button>}
    </form>
  );
}
export const Glass = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M7 2.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8M10.3 10.3l3.3 3.3" /></svg>;
