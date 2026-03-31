import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BTree } from '../src/index.js';

describe('BTree basics', () => {
  it('should create empty tree', () => {
    const tree = new BTree(3);
    assert.equal(tree.size, 0);
    assert.equal(tree.get(1), undefined);
  });

  it('should insert and retrieve single key', () => {
    const tree = new BTree(3);
    tree.set(5, 'hello');
    assert.equal(tree.get(5), 'hello');
    assert.equal(tree.size, 1);
  });

  it('should insert and retrieve multiple keys', () => {
    const tree = new BTree(3);
    tree.set(3, 'c'); tree.set(1, 'a'); tree.set(2, 'b');
    assert.equal(tree.get(1), 'a');
    assert.equal(tree.get(2), 'b');
    assert.equal(tree.get(3), 'c');
    assert.equal(tree.size, 3);
  });

  it('should update existing key', () => {
    const tree = new BTree(3);
    tree.set(1, 'old');
    tree.set(1, 'new');
    assert.equal(tree.get(1), 'new');
    assert.equal(tree.size, 1);
  });

  it('should return undefined for missing keys', () => {
    const tree = new BTree(3);
    tree.set(1, 'a');
    assert.equal(tree.get(99), undefined);
  });

  it('should check has()', () => {
    const tree = new BTree(3);
    tree.set(5, 'x');
    assert.equal(tree.has(5), true);
    assert.equal(tree.has(3), false);
  });

  it('should reject order < 2', () => {
    assert.throws(() => new BTree(1));
  });
});

describe('BTree insertion (triggers splitting)', () => {
  it('should handle root split (order 2)', () => {
    const tree = new BTree(2);
    // Max keys per node = 3, triggers split at 4
    for (let i = 1; i <= 10; i++) tree.set(i, `v${i}`);
    for (let i = 1; i <= 10; i++) assert.equal(tree.get(i), `v${i}`);
    assert.equal(tree.size, 10);
    assert.ok(tree.verify(), 'Tree invariants violated');
  });

  it('should handle sequential insertion (order 3)', () => {
    const tree = new BTree(3);
    for (let i = 1; i <= 50; i++) tree.set(i, i * 10);
    for (let i = 1; i <= 50; i++) assert.equal(tree.get(i), i * 10);
    assert.equal(tree.size, 50);
    assert.ok(tree.verify());
  });

  it('should handle reverse insertion', () => {
    const tree = new BTree(3);
    for (let i = 50; i >= 1; i--) tree.set(i, i);
    for (let i = 1; i <= 50; i++) assert.equal(tree.get(i), i);
    assert.ok(tree.verify());
  });

  it('should handle random insertion', () => {
    const tree = new BTree(4);
    const keys = Array.from({ length: 100 }, (_, i) => i);
    // Shuffle
    for (let i = keys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [keys[i], keys[j]] = [keys[j], keys[i]];
    }
    for (const k of keys) tree.set(k, k * 2);
    for (let i = 0; i < 100; i++) assert.equal(tree.get(i), i * 2);
    assert.equal(tree.size, 100);
    assert.ok(tree.verify());
  });
});

describe('BTree deletion', () => {
  it('should delete from leaf', () => {
    const tree = new BTree(3);
    tree.set(1, 'a'); tree.set(2, 'b'); tree.set(3, 'c');
    assert.equal(tree.delete(2), true);
    assert.equal(tree.get(2), undefined);
    assert.equal(tree.size, 2);
    assert.ok(tree.verify());
  });

  it('should return false for missing key', () => {
    const tree = new BTree(3);
    tree.set(1, 'a');
    assert.equal(tree.delete(99), false);
    assert.equal(tree.size, 1);
  });

  it('should delete all keys', () => {
    const tree = new BTree(2);
    for (let i = 1; i <= 10; i++) tree.set(i, i);
    for (let i = 1; i <= 10; i++) {
      assert.equal(tree.delete(i), true);
      assert.ok(tree.verify(), `Tree invalid after deleting ${i}`);
    }
    assert.equal(tree.size, 0);
  });

  it('should handle deletion with redistribution', () => {
    const tree = new BTree(3);
    for (let i = 1; i <= 20; i++) tree.set(i, i);
    for (let i = 1; i <= 10; i++) {
      tree.delete(i);
      assert.ok(tree.verify(), `Invalid after deleting ${i}`);
    }
    for (let i = 11; i <= 20; i++) assert.equal(tree.get(i), i);
  });

  it('should handle random deletion', () => {
    const tree = new BTree(3);
    const keys = Array.from({ length: 50 }, (_, i) => i);
    for (const k of keys) tree.set(k, k);

    // Shuffle for random deletion order
    const delOrder = [...keys];
    for (let i = delOrder.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [delOrder[i], delOrder[j]] = [delOrder[j], delOrder[i]];
    }

    for (const k of delOrder) {
      assert.equal(tree.delete(k), true, `Failed to delete ${k}`);
      assert.ok(tree.verify(), `Invalid after deleting ${k}`);
    }
    assert.equal(tree.size, 0);
  });
});

describe('BTree range queries', () => {
  it('should return range of keys', () => {
    const tree = new BTree(3);
    for (let i = 0; i < 20; i++) tree.set(i, i * 10);
    const result = tree.range(5, 10);
    assert.equal(result.length, 6); // 5,6,7,8,9,10
    assert.deepEqual(result.map(([k]) => k), [5, 6, 7, 8, 9, 10]);
  });

  it('should return empty for out-of-range query', () => {
    const tree = new BTree(3);
    for (let i = 0; i < 10; i++) tree.set(i, i);
    assert.equal(tree.range(50, 100).length, 0);
  });

  it('should return all entries with full range', () => {
    const tree = new BTree(3);
    for (let i = 0; i < 10; i++) tree.set(i, i);
    assert.equal(tree.range(-Infinity, Infinity).length, 10);
  });
});

describe('BTree iteration', () => {
  it('should iterate in sorted order', () => {
    const tree = new BTree(3);
    tree.set(5, 'e'); tree.set(3, 'c'); tree.set(7, 'g'); tree.set(1, 'a');
    const entries = tree.entries();
    assert.deepEqual(entries.map(([k]) => k), [1, 3, 5, 7]);
  });

  it('should support Symbol.iterator', () => {
    const tree = new BTree(3);
    for (let i = 0; i < 5; i++) tree.set(i, i);
    const keys = [...tree].map(([k]) => k);
    assert.deepEqual(keys, [0, 1, 2, 3, 4]);
  });
});

describe('BTree properties', () => {
  it('should report correct height', () => {
    const tree = new BTree(2);
    assert.equal(tree.height(), 0); // Empty tree has height 0
    for (let i = 0; i < 20; i++) tree.set(i, i);
    assert.ok(tree.height() >= 2, `Expected height >= 2, got ${tree.height()}`);
  });

  it('should work with string keys', () => {
    const tree = new BTree(3);
    tree.set('banana', 2); tree.set('apple', 1); tree.set('cherry', 3);
    assert.equal(tree.get('apple'), 1);
    assert.equal(tree.get('banana'), 2);
    assert.equal(tree.get('cherry'), 3);
    assert.deepEqual(tree.entries().map(([k]) => k), ['apple', 'banana', 'cherry']);
  });

  it('should handle large dataset', () => {
    const tree = new BTree(10);
    const n = 1000;
    for (let i = 0; i < n; i++) tree.set(i, i);
    assert.equal(tree.size, n);
    for (let i = 0; i < n; i++) assert.equal(tree.get(i), i);
    assert.ok(tree.verify());
    // B-tree height should be logarithmic
    assert.ok(tree.height() <= 4, `Height ${tree.height()} too tall for ${n} keys`);
  });

  it('should handle different orders', () => {
    for (const order of [2, 3, 5, 10, 50]) {
      const tree = new BTree(order);
      for (let i = 0; i < 100; i++) tree.set(i, i);
      assert.equal(tree.size, 100);
      assert.ok(tree.verify(), `Order ${order} failed verify`);
    }
  });
});

describe('BTree stress test', () => {
  it('should handle interleaved insert/delete/search', () => {
    const tree = new BTree(4);
    const map = new Map(); // Reference implementation

    for (let i = 0; i < 500; i++) {
      const op = Math.random();
      const key = Math.floor(Math.random() * 100);

      if (op < 0.5) {
        // Insert
        tree.set(key, key * 3);
        map.set(key, key * 3);
      } else if (op < 0.8) {
        // Search
        assert.equal(tree.get(key), map.get(key));
      } else {
        // Delete
        const treeResult = tree.delete(key);
        const mapResult = map.delete(key);
        assert.equal(treeResult, mapResult);
      }

      assert.equal(tree.size, map.size);
    }

    assert.ok(tree.verify());

    // Final verification
    for (const [key, value] of map) {
      assert.equal(tree.get(key), value);
    }
  });
});
