import { gsap } from 'gsap'
import type { Directive } from 'vue'
import type { ResolvedTheme } from '@/tsInterface/index'

const reveals = new WeakMap<HTMLElement, gsap.MatchMedia>()

function reveal(element: HTMLElement, self = false) {
  reveals.get(element)?.revert()
  const media = gsap.matchMedia()
  reveals.set(element, media)
  media.add('(prefers-reduced-motion: no-preference)', () => {
    if (!element.getClientRects().length) return
    const targets = self
      ? [element]
      : Array.from(element.children)
          .filter((child) => child instanceof HTMLElement && child.getClientRects().length)
          .slice(0, 18)
    if (!targets.length) return
    gsap.fromTo(
      targets,
      { opacity: 0, y: 10 },
      {
        opacity: 1,
        y: 0,
        duration: 0.32,
        ease: 'power2.out',
        stagger: { amount: 0.12 },
        clearProps: 'opacity,transform',
      },
    )
  })
}

/** Explicit keys prevent playback ticks or unrelated reactive updates from replaying an animation. */
export const revealDirective: Directive<HTMLElement, unknown> = {
  mounted(element, binding) {
    reveal(element, binding.modifiers.self)
  },
  updated(element, binding) {
    if (binding.value !== binding.oldValue) reveal(element, binding.modifiers.self)
  },
  beforeUnmount(element) {
    reveals.get(element)?.revert()
    reveals.delete(element)
  },
}

const dialogListeners = new WeakMap<HTMLDialogElement, () => void>()
export const dialogMotionDirective: Directive<HTMLDialogElement> = {
  mounted(element) {
    const onToggle = () => {
      if (element.open) reveal(element, true)
      else reveals.get(element)?.revert()
    }
    dialogListeners.set(element, onToggle)
    element.addEventListener('toggle', onToggle)
  },
  beforeUnmount(element) {
    const listener = dialogListeners.get(element)
    if (listener) element.removeEventListener('toggle', listener)
    dialogListeners.delete(element)
    reveals.get(element)?.revert()
    reveals.delete(element)
  },
}

const transitions = new WeakMap<Element, gsap.core.Tween>()
export function enterPanel(element: Element, done: () => void) {
  transitions.get(element)?.kill()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    return
  }
  transitions.set(
    element,
    gsap.fromTo(
      element,
      { opacity: 0, y: 8, scale: 0.99 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.24,
        ease: 'power2.out',
        clearProps: 'opacity,transform',
        onComplete: done,
      },
    ),
  )
}
export function leavePanel(element: Element, done: () => void) {
  transitions.get(element)?.kill()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    done()
    return
  }
  transitions.set(
    element,
    gsap.to(element, {
      opacity: 0,
      y: 4,
      duration: 0.14,
      ease: 'power1.in',
      onComplete: done,
    }),
  )
}
export function cancelPanel(element: Element) {
  transitions.get(element)?.kill()
  transitions.delete(element)
  gsap.set(element, { clearProps: 'opacity,transform' })
}

let themeAnimation: gsap.Context | undefined
export function stopThemeMotion() {
  themeAnimation?.revert()
  themeAnimation = undefined
}
export function animateTheme(theme: ResolvedTheme) {
  stopThemeMotion()
  const root = document.documentElement
  if (
    !root.hasAttribute('data-theme') ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    root.setAttribute('data-theme', theme)
    return
  }
  const surfaces = Array.from(
    document.querySelectorAll<HTMLElement>(
      [
        '.os-window',
        '.os-window__titlebar',
        '.os-window__content',
        '.window-sidebar__item',
        '.photos-app',
        '.gallery-sidebar',
        '.music-app',
        '.music-sidebar',
        '.music-library',
        '.now-playing',
        '.books-app',
        '.books-sidebar',
        '.book-reader',
        '.translation-panel',
        '.tv-app',
        '.tv-sidebar',
        '.tv-player',
        '.website-card',
        '.about-view',
        '.profile-card__text',
        '.site-overview',
        '.timeline',
        '.anniversary',
        '.login-card',
        '.login-input__wrapper',
        '.login-input__field',
        '.login-card__title',
        '.error-page',
        '.error-page__card',
        '.user-dialog[open]',
        '.manager-dialog[open]',
      ].join(','),
    ),
  )
    .filter((element) => element.getClientRects().length)
    .slice(0, 80)
  const before = surfaces.map((element) => {
    const style = getComputedStyle(element)
    return {
      backgroundColor: style.backgroundColor,
      color: style.color,
      borderColor: style.borderColor,
    }
  })
  root.setAttribute('data-theme', theme)
  const after = surfaces.map((element) => {
    const style = getComputedStyle(element)
    return {
      backgroundColor: style.backgroundColor,
      color: style.color,
      borderColor: style.borderColor,
    }
  })
  themeAnimation = gsap.context(() => {
    surfaces.forEach((element, index) =>
      gsap.fromTo(element, before[index]!, {
        ...after[index],
        duration: 0.25,
        ease: 'power1.inOut',
        clearProps: 'backgroundColor,color,borderColor',
      }),
    )
  })
}
