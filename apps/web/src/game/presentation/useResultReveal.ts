import { useLayoutEffect, type RefObject } from 'react';
import victory from '../../zonda/scenes/victory.webp';
import defeat from '../../zonda/scenes/defeat.webp';
import { easing, resultTransitionMotion } from './motion.ts';

export function resultLandscape(result: keyof typeof resultTransitionMotion) {
  return result === 'win' ? victory : defeat;
}

export function useResultReveal(
  result: keyof typeof resultTransitionMotion | null,
  battlefield: RefObject<HTMLDivElement | null>,
  section: RefObject<HTMLElement | null>,
  finish: () => void,
) {
  useLayoutEffect(() => {
    const table = battlefield.current;
    const screen = section.current;
    const landscape = screen?.querySelector('img');
    if (!result || !table || !screen || !landscape) {
      return;
    }

    let disposed = false;
    const animations: Animation[] = [];
    function fade(
      element: Element,
      [start, end, offset]: readonly [number, number, number?],
      exit = false,
    ) {
      const animation = element.animate(
        [
          { opacity: exit ? 1 : 0, ...(offset ? { transform: `translateY(${offset}px)` } : {}) },
          { opacity: exit ? 0 : 1, ...(offset ? { transform: 'translateY(0)' } : {}) },
        ],
        {
          delay: start,
          duration: end - start,
          easing: `cubic-bezier(${easing.settle.join(',')})`,
          fill: 'both',
        },
      );
      animations.push(animation);
      return animation;
    }

    void landscape
      .decode()
      .then(() => {
        if (disposed) {
          return;
        }
        const timing = resultTransitionMotion[result];
        fade(table, timing.battlefield, true);
        for (const part of ['landscape', 'heading', 'summary'] as const) {
          for (const element of screen.querySelectorAll(`[data-result-part="${part}"]`)) {
            fade(element, timing[part]);
          }
        }
        const actions = screen.querySelector('[data-result-part="actions"]');
        if (!actions) {
          finish();
          return;
        }
        fade(actions, timing.actions).onfinish = finish;
        screen.style.visibility = 'visible';
      })
      .catch(() => {
        if (!disposed) {
          finish();
        }
      });

    return () => {
      disposed = true;
      for (const animation of animations) {
        animation.onfinish = null;
        animation.cancel();
      }
      screen.style.removeProperty('visibility');
    };
  }, [result, battlefield, section, finish]);
}
