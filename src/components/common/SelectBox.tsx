// ============================================================
//  ROZBALOVACÍ VÝBĚR (kontaktní formulář)
//  – jedna možnost, nebo víc najednou (multiple)
//  – funguje myší, prstem i klávesnicí (šipky, Enter, Esc)
// ============================================================
import { useEffect, useId, useRef, useState, type ComponentType, type KeyboardEvent, type SVGProps } from 'react';
import { CheckIcon, ChevronDownIcon } from '@heroicons/react/24/outline';

export interface SelectOption {
  value: string;
  label: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
}

interface SelectBoxProps {
  id: string;
  labelId: string;
  options: SelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  multiple?: boolean;
  invalid?: boolean;
}

export const SelectBox = ({ id, labelId, options, value, onChange, placeholder = 'Vyberte…', multiple = false, invalid = false }: SelectBoxProps) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();

  // klik nebo ťuknutí mimo výběr ho zavře
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const show = () => {
    setActive(Math.max(0, options.findIndex((o) => value.includes(o.value))));
    setOpen(true);
  };

  const pick = (v: string) => {
    if (multiple) {
      onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
      return;
    }
    onChange([v]);
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Tab') {
      setOpen(false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(e.key)) return;
    if (e.key === 'Escape' && !open) return;
    e.preventDefault();
    if (!open) show();
    else if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown') setActive((a) => Math.min(options.length - 1, a + 1));
    else if (e.key === 'ArrowUp') setActive((a) => Math.max(0, a - 1));
    else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(options.length - 1);
    else pick(options[active].value);
  };

  const text = options.filter((o) => value.includes(o.value)).map((o) => o.label).join(', ');

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={`${labelId} ${id}`}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        className={`contact-input w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-colors ${
          text ? 'text-white' : 'text-gray-400'
        } ${open ? '!border-cyan-400' : ''} ${invalid ? '!border-red-400' : ''}`}
      >
        <span className="flex-1 min-w-0">{text || placeholder}</span>
        <ChevronDownIcon className={`w-5 h-5 flex-none text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute z-30 left-0 right-0 top-full mt-2 rounded-xl border border-white/15 bg-[#17171c] shadow-2xl shadow-black/60 overflow-hidden">
          <ul id={listId} role="listbox" aria-multiselectable={multiple} aria-labelledby={labelId} className="max-h-80 overflow-y-auto p-1.5">
            {options.map((o, i) => {
              const on = value.includes(o.value);
              return (
                <li
                  key={o.value}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={on}
                  onClick={() => pick(o.value)}
                  onPointerMove={() => setActive(i)}
                  className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm cursor-pointer select-none ${
                    i === active ? 'bg-white/10' : ''
                  } ${on ? 'text-white font-semibold' : 'text-gray-300'}`}
                >
                  {multiple && (
                    <span
                      aria-hidden="true"
                      className={`w-5 h-5 flex-none rounded-md border flex items-center justify-center ${on ? 'bg-brand border-transparent' : 'border-white/30'}`}
                    >
                      {on && <CheckIcon className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                    </span>
                  )}
                  {o.icon && <o.icon className="w-5 h-5 flex-none text-gray-400" aria-hidden="true" />}
                  <span className="flex-1">{o.label}</span>
                  {!multiple && on && <CheckIcon className="w-4 h-4 flex-none text-cyan-400" aria-hidden="true" />}
                </li>
              );
            })}
          </ul>
          {multiple && (
            <div className="p-1.5 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  button.current?.focus({ preventScroll: true });
                }}
                className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-white/10 hover:bg-white/15 transition-colors"
              >
                Hotovo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
