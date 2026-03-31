// btree.js — B-tree key-value store
//
// A B-tree of order t has the following properties:
// 1. Every node has at most 2t-1 keys
// 2. Every internal node has at most 2t children
// 3. Every node except root has at least t-1 keys
// 4. Root has at least 1 key (if tree is non-empty)
// 5. All leaves are at the same depth

export class BTreeNode {
  constructor(isLeaf = true) {
    this.keys = [];      // Array of keys (sorted)
    this.values = [];    // Array of values (parallel to keys)
    this.children = [];  // Array of child nodes (length = keys.length + 1 for internal nodes)
    this.isLeaf = isLeaf;
  }
}

export class BTree {
  constructor(order = 3) {
    // Order t: min keys per node = t-1, max keys = 2t-1
    if (order < 2) throw new Error('B-tree order must be >= 2');
    this.t = order;
    this.root = new BTreeNode(true);
    this.size = 0;
  }

  // Search for a key, returns the value or undefined
  get(key) {
    return this._search(this.root, key);
  }

  _search(node, key) {
    let i = 0;
    while (i < node.keys.length && key > node.keys[i]) i++;

    if (i < node.keys.length && key === node.keys[i]) {
      return node.values[i];
    }

    if (node.isLeaf) return undefined;

    return this._search(node.children[i], key);
  }

  // Check if a key exists
  has(key) {
    return this.get(key) !== undefined;
  }

  // Insert or update a key-value pair
  set(key, value) {
    const root = this.root;

    // If root is full, split it first
    if (root.keys.length === 2 * this.t - 1) {
      const newRoot = new BTreeNode(false);
      newRoot.children.push(root);
      this._splitChild(newRoot, 0);
      this.root = newRoot;
    }

    this._insertNonFull(this.root, key, value);
  }

  _insertNonFull(node, key, value) {
    let i = node.keys.length - 1;

    if (node.isLeaf) {
      // Find position and check for duplicate
      let pos = 0;
      while (pos < node.keys.length && key > node.keys[pos]) pos++;

      if (pos < node.keys.length && key === node.keys[pos]) {
        // Update existing key
        node.values[pos] = value;
        return;
      }

      // Insert at position
      node.keys.splice(pos, 0, key);
      node.values.splice(pos, 0, value);
      this.size++;
    } else {
      // Find child to descend into
      while (i >= 0 && key < node.keys[i]) i--;

      // Check for update
      if (i >= 0 && key === node.keys[i]) {
        node.values[i] = value;
        return;
      }

      i++;

      // Split child if full
      if (node.children[i].keys.length === 2 * this.t - 1) {
        this._splitChild(node, i);
        if (key === node.keys[i]) {
          node.values[i] = value;
          return;
        }
        if (key > node.keys[i]) i++;
      }

      this._insertNonFull(node.children[i], key, value);
    }
  }

  // Split child at index i of parent
  _splitChild(parent, i) {
    const t = this.t;
    const child = parent.children[i];
    const sibling = new BTreeNode(child.isLeaf);

    // Move upper half of keys/values to sibling
    sibling.keys = child.keys.splice(t);
    sibling.values = child.values.splice(t);

    // Median goes up to parent
    const medianKey = child.keys.pop();
    const medianValue = child.values.pop();

    // Move children if not leaf
    if (!child.isLeaf) {
      sibling.children = child.children.splice(t);
    }

    // Insert median into parent
    parent.keys.splice(i, 0, medianKey);
    parent.values.splice(i, 0, medianValue);
    parent.children.splice(i + 1, 0, sibling);
  }

  // Delete a key
  delete(key) {
    if (!this.root.keys.length) return false;

    const result = this._delete(this.root, key);

    // If root has no keys but has a child, shrink tree
    if (this.root.keys.length === 0 && !this.root.isLeaf) {
      this.root = this.root.children[0];
    }

    if (result) this.size--;
    return result;
  }

  _delete(node, key) {
    const t = this.t;
    let i = 0;
    while (i < node.keys.length && key > node.keys[i]) i++;

    if (i < node.keys.length && key === node.keys[i]) {
      // Found key in this node
      if (node.isLeaf) {
        node.keys.splice(i, 1);
        node.values.splice(i, 1);
        return true;
      }

      // Internal node — replace with predecessor or successor
      const leftChild = node.children[i];
      const rightChild = node.children[i + 1];

      if (leftChild.keys.length >= t) {
        // Use predecessor
        const [predKey, predValue] = this._findMax(leftChild);
        node.keys[i] = predKey;
        node.values[i] = predValue;
        return this._delete(leftChild, predKey);
      } else if (rightChild.keys.length >= t) {
        // Use successor
        const [succKey, succValue] = this._findMin(rightChild);
        node.keys[i] = succKey;
        node.values[i] = succValue;
        return this._delete(rightChild, succKey);
      } else {
        // Merge children
        this._merge(node, i);
        return this._delete(node.children[i], key);
      }
    } else {
      // Key not in this node
      if (node.isLeaf) return false;

      // Ensure child has enough keys
      if (node.children[i].keys.length < t) {
        this._fill(node, i);
        // After fill, the index might have changed
        if (i > node.keys.length) i--;
      }

      // Re-find position after potential restructuring
      let j = 0;
      while (j < node.keys.length && key > node.keys[j]) j++;
      if (j < node.keys.length && key === node.keys[j]) {
        return this._delete(node, key); // Retry at this level
      }

      return this._delete(node.children[j], key);
    }
  }

  _findMax(node) {
    while (!node.isLeaf) node = node.children[node.children.length - 1];
    const i = node.keys.length - 1;
    return [node.keys[i], node.values[i]];
  }

  _findMin(node) {
    while (!node.isLeaf) node = node.children[0];
    return [node.keys[0], node.values[0]];
  }

  _fill(node, i) {
    const t = this.t;

    if (i > 0 && node.children[i - 1].keys.length >= t) {
      // Borrow from left sibling
      this._borrowFromLeft(node, i);
    } else if (i < node.children.length - 1 && node.children[i + 1].keys.length >= t) {
      // Borrow from right sibling
      this._borrowFromRight(node, i);
    } else {
      // Merge with a sibling
      if (i < node.children.length - 1) {
        this._merge(node, i);
      } else {
        this._merge(node, i - 1);
      }
    }
  }

  _borrowFromLeft(parent, i) {
    const child = parent.children[i];
    const left = parent.children[i - 1];

    // Move parent key down to child
    child.keys.unshift(parent.keys[i - 1]);
    child.values.unshift(parent.values[i - 1]);

    // Move left sibling's last key up to parent
    parent.keys[i - 1] = left.keys.pop();
    parent.values[i - 1] = left.values.pop();

    // Move left sibling's last child to child's first position
    if (!left.isLeaf) {
      child.children.unshift(left.children.pop());
    }
  }

  _borrowFromRight(parent, i) {
    const child = parent.children[i];
    const right = parent.children[i + 1];

    // Move parent key down to child
    child.keys.push(parent.keys[i]);
    child.values.push(parent.values[i]);

    // Move right sibling's first key up to parent
    parent.keys[i] = right.keys.shift();
    parent.values[i] = right.values.shift();

    // Move right sibling's first child to child's last position
    if (!right.isLeaf) {
      child.children.push(right.children.shift());
    }
  }

  _merge(parent, i) {
    const left = parent.children[i];
    const right = parent.children[i + 1];

    // Move parent key down
    left.keys.push(parent.keys[i]);
    left.values.push(parent.values[i]);

    // Move all right keys/values/children to left
    left.keys.push(...right.keys);
    left.values.push(...right.values);
    if (!right.isLeaf) {
      left.children.push(...right.children);
    }

    // Remove from parent
    parent.keys.splice(i, 1);
    parent.values.splice(i, 1);
    parent.children.splice(i + 1, 1);
  }

  // Range query: returns all [key, value] pairs where min <= key <= max
  range(min, max) {
    const result = [];
    this._range(this.root, min, max, result);
    return result;
  }

  _range(node, min, max, result) {
    let i = 0;
    while (i < node.keys.length && node.keys[i] < min) i++;

    while (i < node.keys.length && node.keys[i] <= max) {
      if (!node.isLeaf) {
        this._range(node.children[i], min, max, result);
      }
      result.push([node.keys[i], node.values[i]]);
      i++;
    }

    if (!node.isLeaf && i < node.children.length) {
      this._range(node.children[i], min, max, result);
    }
  }

  // In-order traversal: returns all [key, value] pairs sorted
  entries() {
    const result = [];
    this._inorder(this.root, result);
    return result;
  }

  _inorder(node, result) {
    for (let i = 0; i < node.keys.length; i++) {
      if (!node.isLeaf) this._inorder(node.children[i], result);
      result.push([node.keys[i], node.values[i]]);
    }
    if (!node.isLeaf && node.children.length > node.keys.length) {
      this._inorder(node.children[node.keys.length], result);
    }
  }

  // Iterator
  *[Symbol.iterator]() {
    yield* this._iter(this.root);
  }

  *_iter(node) {
    for (let i = 0; i < node.keys.length; i++) {
      if (!node.isLeaf) yield* this._iter(node.children[i]);
      yield [node.keys[i], node.values[i]];
    }
    if (!node.isLeaf && node.children.length > node.keys.length) {
      yield* this._iter(node.children[node.keys.length]);
    }
  }

  // Tree height
  height() {
    let h = 0;
    let node = this.root;
    while (!node.isLeaf) {
      node = node.children[0];
      h++;
    }
    return h;
  }

  // Verify B-tree invariants (for testing)
  verify() {
    return this._verify(this.root, null, null, 0, this.height());
  }

  _verify(node, minKey, maxKey, depth, expectedLeafDepth) {
    // Check key bounds
    for (const key of node.keys) {
      if (minKey !== null && key < minKey) return false;
      if (maxKey !== null && key > maxKey) return false;
    }

    // Check keys are sorted
    for (let i = 1; i < node.keys.length; i++) {
      if (node.keys[i] <= node.keys[i - 1]) return false;
    }

    // Check key count
    if (node !== this.root) {
      if (node.keys.length < this.t - 1) return false;
    }
    if (node.keys.length > 2 * this.t - 1) return false;

    // Check leaf depth
    if (node.isLeaf) {
      if (depth !== expectedLeafDepth) return false;
      return true;
    }

    // Check children count
    if (node.children.length !== node.keys.length + 1) return false;

    // Verify children
    for (let i = 0; i <= node.keys.length; i++) {
      const lo = i === 0 ? minKey : node.keys[i - 1];
      const hi = i === node.keys.length ? maxKey : node.keys[i];
      if (!this._verify(node.children[i], lo, hi, depth + 1, expectedLeafDepth)) return false;
    }

    return true;
  }
}
