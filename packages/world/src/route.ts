/**
 * Camino más barato (Dijkstra) por casillas en cruz. `cost(i)` es lo que
 * cuesta entrar en la casilla `i` (infinito = no se entra) y `isGoal(i)`
 * dice dónde se puede acabar: el primer destino al que se llega es el más
 * barato. Devuelve los índices del recorrido (con el principio y el final)
 * o null si no se llega a ningún destino.
 */
export function cheapestRoute(
  width: number,
  height: number,
  start: number,
  isGoal: (i: number) => boolean,
  cost: (i: number) => number,
): number[] | null {
  const total = width * height;
  const best = new Float64Array(total).fill(Number.POSITIVE_INFINITY);
  const previous = new Int32Array(total).fill(-1);
  const heap = new MinHeap();
  best[start] = 0;
  heap.push(0, start);
  let goal = -1;

  while (heap.size > 0) {
    const [current, currentCost] = heap.pop();
    if (currentCost > (best[current] ?? 0)) continue;
    if (current !== start && isGoal(current)) {
      goal = current;
      break;
    }
    const x = current % width;
    const y = (current - x) / width;
    // Mismo orden que `neighbors` (arriba, abajo, izquierda, derecha): así los empates salen igual que siempre.
    for (let k = 0; k < 4; k++) {
      let n: number;
      if (k === 0) n = y > 0 ? current - width : -1;
      else if (k === 1) n = y < height - 1 ? current + width : -1;
      else if (k === 2) n = x > 0 ? current - 1 : -1;
      else n = x < width - 1 ? current + 1 : -1;
      if (n < 0) continue;
      const step = cost(n);
      if (!Number.isFinite(step)) continue;
      const next = currentCost + step;
      if (next < (best[n] ?? Number.POSITIVE_INFINITY)) {
        best[n] = next;
        previous[n] = current;
        heap.push(next, n);
      }
    }
  }

  if (goal === -1) return null;
  const route: number[] = [];
  for (let i = goal; i !== -1; i = previous[i] ?? -1) route.push(i);
  return route.reverse();
}

/** Montículo mínimo por coste, en arrays con tipo; en empate sale antes el índice menor, para que sea reproducible. */
export class MinHeap {
  private costs = new Float64Array(256);
  private items = new Int32Array(256);
  private length = 0;

  get size(): number {
    return this.length;
  }

  push(cost: number, item: number): void {
    if (this.length === this.items.length) {
      const costs = new Float64Array(this.length * 2);
      costs.set(this.costs);
      this.costs = costs;
      const items = new Int32Array(this.length * 2);
      items.set(this.items);
      this.items = items;
    }
    let i = this.length++;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      const pc = this.costs[parent] ?? 0;
      const pi = this.items[parent] ?? 0;
      if (pc < cost || (pc === cost && pi < item)) break;
      this.costs[i] = pc;
      this.items[i] = pi;
      i = parent;
    }
    this.costs[i] = cost;
    this.items[i] = item;
  }

  /** Saca el de menor coste: [elemento, coste]. Solo se llama con size > 0. */
  pop(): [number, number] {
    const top: [number, number] = [this.items[0] ?? -1, this.costs[0] ?? 0];
    const last = --this.length;
    if (last > 0) {
      const cost = this.costs[last] ?? 0;
      const item = this.items[last] ?? 0;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        if (left >= last) break;
        const right = left + 1;
        let child = left;
        if (right < last) {
          const lc = this.costs[left] ?? 0;
          const rc = this.costs[right] ?? 0;
          if (rc < lc || (rc === lc && (this.items[right] ?? 0) < (this.items[left] ?? 0))) child = right;
        }
        const cc = this.costs[child] ?? 0;
        const ci = this.items[child] ?? 0;
        if (cost < cc || (cost === cc && item < ci)) break;
        this.costs[i] = cc;
        this.items[i] = ci;
        i = child;
      }
      this.costs[i] = cost;
      this.items[i] = item;
    }
    return top;
  }
}
