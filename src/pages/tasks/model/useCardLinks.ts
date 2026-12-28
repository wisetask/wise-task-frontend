import { onBeforeUnmount, onMounted, shallowRef, type Ref } from "vue";
import { isTyping } from "./isTyping";
import { chainLinks, codeMatches, GRAPH_CODE, pushCode } from "./searchMotion";

const LINK_TIME = 2400;
const LINK_LIMIT = 24;
const EDGE_OFFSET = 26;

export interface LinkPoint {
  x: number;
  y: number;
}

export interface LinkScene {
  key: number;
  width: number;
  height: number;
  points: LinkPoint[];
  links: number[][];
}

export function linkPoints(cards: DOMRect[], area: DOMRect): LinkPoint[] {
  return cards.map((card, index) => ({
    x: Math.round(
      (index % 2 === 0 ? card.left + EDGE_OFFSET : card.right - EDGE_OFFSET) - area.left,
    ),
    y: Math.round(card.top + card.height / 2 - area.top),
  }));
}

export function useCardLinks(page: Ref<HTMLElement | null>, list: Ref<HTMLElement | null>) {
  const scene = shallowRef<LinkScene | null>(null);
  let typed: string[] = [];
  let timer = 0;

  function linkCards() {
    if (list.value === null || page.value === null) {
      return;
    }
    const area = page.value.getBoundingClientRect();
    const cards = Array.from(list.value.children).slice(0, LINK_LIMIT);
    const points = linkPoints(
      cards.map((card) => card.getBoundingClientRect()),
      area,
    );
    if (points.length < 2) {
      return;
    }
    window.clearTimeout(timer);
    scene.value = {
      key: Date.now(),
      width: Math.round(area.width),
      height: Math.round(page.value.scrollHeight),
      points,
      links: chainLinks(points.length),
    };
    timer = window.setTimeout(() => {
      scene.value = null;
    }, LINK_TIME);
  }

  function onKeydown(event: KeyboardEvent) {
    if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    typed = pushCode(typed, event.code, GRAPH_CODE);
    if (codeMatches(typed, GRAPH_CODE)) {
      typed = [];
      linkCards();
    }
  }

  onMounted(() => {
    window.addEventListener("keydown", onKeydown);
  });

  onBeforeUnmount(() => {
    window.removeEventListener("keydown", onKeydown);
    window.clearTimeout(timer);
  });

  return scene;
}
