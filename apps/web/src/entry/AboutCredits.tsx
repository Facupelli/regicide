import type { ReactNode } from 'react';
import { TableSheet } from '../game/table/TableSheet.tsx';

export function AboutCredits({ trigger }: { trigger: ReactNode }) {
  return (
    <TableSheet title="About & Credits" trigger={trigger}>
      <div className="space-y-5">
        <p>
          Zonda is an unofficial, fan-made version of Regicide, with artwork inspired by the Andes
          of San Juan, Argentina.
        </p>
        <dl className="space-y-5 border-t border-border/50 pt-5 [&_dd]:mt-1 [&_dt]:text-xs [&_dt]:font-bold [&_dt]:text-primary [&_dt]:uppercase">
          <div>
            <dt>Original game design</dt>
            <dd>Paul Abrahams, Luke Badger and Andy Richdale</dd>
          </div>
          <div>
            <dt>Regicide publisher</dt>
            <dd>Badgers From Mars</dd>
          </div>
          <div>
            <dt>Zonda design & development</dt>
            <dd>Facundo Pellicer</dd>
          </div>
        </dl>
        <p className="text-sm text-muted-foreground">
          Zonda is independent and is not affiliated with or endorsed by Badgers From Mars.
        </p>
        <a
          className="inline-flex min-h-11 items-center gap-2 font-bold text-primary hover:underline"
          href="https://www.regicidegame.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Visit the official Regicide website <span aria-hidden="true">↗</span>
        </a>
      </div>
    </TableSheet>
  );
}
