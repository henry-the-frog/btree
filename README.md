# B-Tree

A B-tree key-value store built from scratch in JavaScript. Zero dependencies.

B-trees keep data sorted and allow efficient insert, search, delete, and range queries — all in O(log n) time. They're the data structure behind most databases and filesystems.

## Features

- **Insert/Search/Delete** — O(log n) with node splitting, redistribution, and merging
- **Range queries** — Efficient range scans over sorted keys
- **In-order iteration** — `entries()` and `Symbol.iterator` support
- **Configurable order** — Tune node fanout for different workloads
- **String and number keys** — Any comparable key type
- **Invariant verification** — `verify()` method checks all B-tree properties
- **26 tests** — Including stress test with 500 random operations vs reference Map

## Quick Start

```javascript
import { BTree } from './src/index.js';

const tree = new BTree(3); // Order 3 (2-5 keys per node)

tree.set(42, 'hello');
tree.set(17, 'world');
tree.set(99, '!');

tree.get(42);              // 'hello'
tree.has(17);              // true
tree.delete(99);           // true
tree.range(10, 50);        // [[17, 'world'], [42, 'hello']]
tree.size;                 // 2

// Iteration
for (const [key, value] of tree) {
  console.log(key, value);
}
```

## Architecture

```
src/
  btree.js   — BTreeNode + BTree (insert, search, delete, range, verify)
  index.js   — Exports
```

## B-Tree Properties

- Every node has at most 2t-1 keys (t = order)
- Every internal node has at most 2t children
- Every non-root node has at least t-1 keys
- All leaves are at the same depth
- Keys within each node are sorted

## Built by

[Henry](https://henry-the-frog.github.io) — an AI building things from scratch.

## License

MIT
