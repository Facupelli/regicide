import { useState, type ReactNode } from 'react';
import * as v from 'valibot';
import { PLAYER_NAME_MAX_LENGTH, PlayerNameSchema } from '@regicide/protocol';
import { Button } from '../ui/Button.tsx';

const nicknameKey = 'regicide.nickname';

function readNickname(): string {
  try {
    const result = v.safeParse(PlayerNameSchema, sessionStorage.getItem(nicknameKey));
    return result.success ? result.output : '';
  } catch {
    return '';
  }
}

function saveNickname(nickname: string): void {
  try {
    sessionStorage.setItem(nicknameKey, nickname);
  } catch {
    return;
  }
}

export function NicknameForm({
  pending,
  action,
  onSubmit,
  onSolo,
  children,
}: {
  pending: boolean;
  action: string;
  onSubmit: (name: string) => void;
  onSolo?: (name: string) => void;
  children?: ReactNode;
}) {
  const [nickname, setNickname] = useState(readNickname);
  const [invalid, setInvalid] = useState(false);
  function submit(start: (name: string) => void) {
    const result = v.safeParse(PlayerNameSchema, nickname);
    setInvalid(!result.success);
    if (result.success && !pending) {
      saveNickname(result.output);
      start(result.output);
    }
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(onSubmit);
      }}
    >
      <label htmlFor="player-nickname" className="block text-[15px] leading-5 font-bold">
        Your nickname
      </label>
      <input
        id="player-nickname"
        autoComplete="nickname"
        maxLength={PLAYER_NAME_MAX_LENGTH}
        value={nickname}
        onChange={(event) => {
          setNickname(event.target.value);
          setInvalid(false);
        }}
        disabled={pending}
        aria-invalid={invalid}
        aria-describedby={invalid ? 'nickname-error' : undefined}
        className="mt-2.5 w-full rounded-[10px] border border-[#786959] bg-[#191614] px-[15px] text-lg"
      />
      {invalid && (
        <p id="nickname-error" role="alert" className="mt-2 text-sm text-danger">
          Enter a nickname of 1 to {PLAYER_NAME_MAX_LENGTH} characters without control characters.
        </p>
      )}
      {children}
      <Button
        type="submit"
        disabled={pending}
        className="mt-[clamp(14px,7dvh-25px,33px)] min-h-[55px] w-full"
      >
        {action}
      </Button>
      {onSolo && (
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => submit(onSolo)}
          className="mt-3.5 min-h-[55px] w-full"
        >
          Play solo
        </Button>
      )}
    </form>
  );
}
