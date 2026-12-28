import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { compareNames, findVertex, setDirected, type Graph, type Trace } from "@/entities/graph";
import type { UiSelectOption } from "@/shared/ui";
import { findAlgorithm, firstVertexId, lastVertexId, type AlgorithmInfo } from "../lib/catalog";

const EMPTY_TRACE: Trace = { steps: [], error: "" };

export function useAlgorithm() {
  const route = useRoute();
  const router = useRouter();
  const info = ref<AlgorithmInfo>(findAlgorithm(String(route.query.a ?? "")));
  const graph = ref<Graph>(info.value.example());
  const startId = ref(firstVertexId(graph.value));
  const finishId = ref(lastVertexId(graph.value));
  const editing = ref(false);
  const isOwnGraph = ref(false);
  const canvasKey = ref(0);

  const trace = computed<Trace>(() =>
    editing.value ? EMPTY_TRACE : info.value.run(graph.value, startId.value, finishId.value),
  );
  const vertexOptions = computed<UiSelectOption[]>(() =>
    graph.value.vertices
      .slice()
      .sort((first, second) => compareNames(first.label, second.label))
      .map(({ id, label }) => ({ value: id, label })),
  );
  const wantsDirected = computed(() => info.value.onlyDirected === true && !graph.value.isDirected);

  function show(next: Graph, isOwn: boolean) {
    graph.value = next;
    startId.value = firstVertexId(next);
    finishId.value = lastVertexId(next);
    isOwnGraph.value = isOwn;
    editing.value = false;
    canvasKey.value = canvasKey.value + 1;
  }

  function choose(next: AlgorithmInfo) {
    if (next.id === info.value.id) {
      return;
    }
    info.value = next;
    router.replace({ query: { a: next.id } });
    editing.value = false;
    if (!isOwnGraph.value) {
      show(next.example(), false);
    }
  }

  function showExample() {
    show(info.value.example(), false);
  }

  function showOwn(next: Graph) {
    show(next, true);
  }

  function toggleEditing() {
    editing.value = !editing.value;
    isOwnGraph.value = true;
    canvasKey.value = canvasKey.value + 1;
  }

  function makeDirected() {
    graph.value = setDirected(graph.value, true);
    isOwnGraph.value = true;
  }

  watch(graph, (value) => {
    if (findVertex(value, startId.value) === undefined) {
      startId.value = firstVertexId(value);
    }
    if (findVertex(value, finishId.value) === undefined) {
      finishId.value = lastVertexId(value);
    }
  });

  return {
    info,
    graph,
    startId,
    finishId,
    editing,
    isOwnGraph,
    canvasKey,
    trace,
    vertexOptions,
    wantsDirected,
    choose,
    showExample,
    showOwn,
    toggleEditing,
    makeDirected,
  };
}
