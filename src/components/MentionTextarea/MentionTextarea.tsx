import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '../../data/users';
import styles from './MentionTextarea.module.css';

export interface MentionTextareaProps {
  users: User[];
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
}

interface MentionState {
  query: string;
  startIndex: number;
  caretRect: { top: number; left: number } | null;
}

export function MentionTextarea({
  users,
  placeholder = 'Введите текст... Начните с @ для упоминания',
  value,
  onChange,
}: MentionTextareaProps) {
  const [internalValue, setInternalValue] = useState(value ?? '');
  const [mentionState, setMentionState] = useState<MentionState | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isSelectingRef = useRef(false);

  const isControlled = value !== undefined;
  const displayValue = isControlled ? value : internalValue;

  const normalizeForSearch = (s: string) =>
    s.toLowerCase().replace(/ё/g, 'е');

  const filterUsers = useCallback(
    (query: string): User[] => {
      const trimmed = query.trim();
      if (!trimmed) return users;

      const search = normalizeForSearch(trimmed);
      return users.filter((u) => {
        const username = normalizeForSearch(u.username);
        const fullName = normalizeForSearch(u.fullName);
        const words = fullName.split(/\s+/);
        return (
          username.includes(search) ||
          fullName.includes(search) ||
          words.some((w) => w.startsWith(search) || w.includes(search))
        );
      });
    },
    [users]
  );

  const getCaretCoordinates = useCallback(() => {
    const textarea = textareaRef.current;
    const mirror = mirrorRef.current;
    if (!textarea || !mirror) return null;

    const style = getComputedStyle(textarea);
    mirror.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: ${textarea.offsetWidth}px;
      padding: ${style.padding};
      font: ${style.font};
      line-height: ${style.lineHeight};
      letter-spacing: ${style.letterSpacing};
      white-space: pre-wrap;
      word-wrap: break-word;
      overflow: hidden;
      visibility: hidden;
      pointer-events: none;
    `;

    const value = textarea.value;
    const caretPos = textarea.selectionStart;
    const textBefore = value.substring(0, caretPos);
    const textAfter = value.substring(caretPos);

    const span = document.createElement('span');
    span.textContent = '\u200b';

    mirror.innerHTML = '';
    mirror.appendChild(document.createTextNode(textBefore));
    mirror.appendChild(span);
    mirror.appendChild(document.createTextNode(textAfter));

    const spanRect = span.getBoundingClientRect();
    return {
      absoluteTop: spanRect.bottom + 2,
      absoluteLeft: spanRect.left,
    };
  }, []);

  const findMentionContext = useCallback((text: string, cursorPos: number) => {
    let start = cursorPos - 1;
    while (start >= 0 && text[start] !== '@' && text[start] !== '\n') {
      start--;
    }
    if (start < 0 || text[start] !== '@') return null;
    const query = text.substring(start + 1, cursorPos);
    return { startIndex: start, query };
  }, []);

  const insertMention = useCallback(
    (username: string) => {
      const textarea = textareaRef.current;
      if (!textarea || !mentionState) return;

      const { startIndex } = mentionState;
      const before = displayValue.substring(0, startIndex);
      const after = displayValue.substring(textarea.selectionStart);
      const newValue = `${before}@${username} ${after}`;

      if (!isControlled) setInternalValue(newValue);
      onChange?.(newValue);
      setMentionState(null);

      requestAnimationFrame(() => {
        const newPos = startIndex + username.length + 2;
        textarea.focus();
        textarea.setSelectionRange(newPos, newPos);
      });
    },
    [mentionState, displayValue, onChange, isControlled]
  );

  const handleInput = useCallback(
    (e: React.FormEvent<HTMLTextAreaElement>) => {
      const textarea = e.currentTarget;
      const newValue = textarea.value;
      const cursorPos = textarea.selectionStart;

      if (!isControlled) setInternalValue(newValue);
      onChange?.(newValue);

      const context = findMentionContext(newValue, cursorPos);
      if (context) {
        const coords = getCaretCoordinates();
        setMentionState({
          query: context.query,
          startIndex: context.startIndex,
          caretRect: coords
            ? { top: coords.absoluteTop, left: coords.absoluteLeft }
            : null,
        });
        setHighlightedIndex(0);
      } else {
        setMentionState(null);
      }
    },
    [findMentionContext, getCaretCoordinates, onChange, isControlled]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!mentionState) return;

      const filtered = filterUsers(mentionState.query);

      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionState(null);
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((i) => (i + 1) % Math.max(1, filtered.length));
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((i) =>
          i <= 0 ? Math.max(0, filtered.length - 1) : i - 1
        );
        return;
      }

      if (e.key === 'Enter' || e.key === 'Tab') {
        if (filtered.length > 0) {
          e.preventDefault();
          insertMention(filtered[highlightedIndex].username);
        }
      }
    },
    [mentionState, filterUsers, highlightedIndex, insertMention]
  );

  const handleSelectUser = useCallback(
    (user: User) => {
      insertMention(user.username);
    },
    [insertMention]
  );

  useEffect(() => {
    if (mentionState) {
      const coords = getCaretCoordinates();
      setMentionState((prev) =>
        prev && coords
          ? {
              ...prev,
              caretRect: { top: coords.absoluteTop, left: coords.absoluteLeft },
            }
          : prev
      );
    }
  }, [mentionState?.query, getCaretCoordinates]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setMentionState(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredUsers = mentionState ? filterUsers(mentionState.query) : [];

  return (
    <div ref={containerRef} className={styles.container}>
      <div className={styles.textareaWrapper}>
        <div className={styles.mirrorWrapper}>
          <div ref={mirrorRef} className={styles.mirror} />
        </div>
        <textarea
        ref={textareaRef}
        className={styles.textarea}
        value={displayValue}
        onInput={handleInput}
        onKeyDown={handleKeyDown}
        onBlur={() => {
          if (isSelectingRef.current) return;
          setMentionState(null);
        }}
        placeholder={placeholder}
        onChange={() => {}}
      />
      </div>
      {mentionState && (
        <div
          ref={dropdownRef}
          className={styles.dropdown}
          style={{
            position: 'fixed',
            top: mentionState.caretRect?.top ?? 0,
            left: mentionState.caretRect?.left ?? 0,
          }}
        >
          {filteredUsers.length > 0 ? (
            <>
              {filteredUsers.map((user, index) => (
                <div
                  key={user.id}
                  className={`${styles.dropdownItem} ${
                    index === highlightedIndex
                      ? styles.dropdownItemHighlighted
                      : ''
                  }`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    isSelectingRef.current = true;
                    handleSelectUser(user);
                    setTimeout(() => { isSelectingRef.current = false; }, 0);
                  }}
                  onMouseEnter={() => setHighlightedIndex(index)}
                >
                  <span className={styles.username}>@{user.username}</span>
                  <span className={styles.fullName}>{user.fullName}</span>
                </div>
              ))}
            </>
          ) : (
            <div className={styles.dropdownEmpty}>Ничего не найдено</div>
          )}
        </div>
      )}
    </div>
  );
}
