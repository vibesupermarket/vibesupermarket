(() => {
  // ../../node_modules/solid-js/dist/solid.js
  var sharedConfig = {
    context: undefined,
    registry: undefined,
    effects: undefined,
    done: false,
    getContextId() {
      return getContextId(this.context.count);
    },
    getNextContextId() {
      return getContextId(this.context.count++);
    }
  };
  function getContextId(count) {
    const num = String(count), len = num.length - 1;
    return sharedConfig.context.id + (len ? String.fromCharCode(96 + len) : "") + num;
  }
  function setHydrateContext(context) {
    sharedConfig.context = context;
  }
  function nextHydrateContext() {
    return {
      ...sharedConfig.context,
      id: sharedConfig.getNextContextId(),
      count: 0
    };
  }
  var IS_DEV = false;
  var equalFn = (a, b) => a === b;
  var $PROXY = Symbol("solid-proxy");
  var SUPPORTS_PROXY = typeof Proxy === "function";
  var $TRACK = Symbol("solid-track");
  var $DEVCOMP = Symbol("solid-dev-component");
  var signalOptions = {
    equals: equalFn
  };
  var ERROR = null;
  var runEffects = runQueue;
  var STALE = 1;
  var PENDING = 2;
  var UNOWNED = {
    owned: null,
    cleanups: null,
    context: null,
    owner: null
  };
  var Owner = null;
  var Transition = null;
  var Scheduler = null;
  var ExternalSourceConfig = null;
  var Listener = null;
  var Updates = null;
  var Effects = null;
  var ExecCount = 0;
  function createRoot(fn, detachedOwner) {
    const listener = Listener, owner = Owner, unowned = fn.length === 0, current = detachedOwner === undefined ? owner : detachedOwner, root = unowned ? UNOWNED : {
      owned: null,
      cleanups: null,
      context: current ? current.context : null,
      owner: current
    }, updateFn = unowned ? fn : () => fn(() => untrack(() => cleanNode(root)));
    Owner = root;
    Listener = null;
    try {
      return runUpdates(updateFn, true);
    } finally {
      Listener = listener;
      Owner = owner;
    }
  }
  function createSignal(value, options) {
    options = options ? Object.assign({}, signalOptions, options) : signalOptions;
    const s = {
      value,
      observers: null,
      observerSlots: null,
      comparator: options.equals || undefined
    };
    const setter = (value) => {
      if (typeof value === "function") {
        if (Transition && Transition.running && Transition.sources.has(s))
          value = value(s.tValue);
        else
          value = value(s.value);
      }
      return writeSignal(s, value);
    };
    return [readSignal.bind(s), setter];
  }
  function createRenderEffect(fn, value, options) {
    const c = createComputation(fn, value, false, STALE);
    if (Scheduler && Transition && Transition.running)
      Updates.push(c);
    else
      updateComputation(c);
  }
  function createEffect(fn, value, options) {
    runEffects = runUserEffects;
    const c = createComputation(fn, value, false, STALE), s = SuspenseContext && useContext(SuspenseContext);
    if (s)
      c.suspense = s;
    if (!options || !options.render)
      c.user = true;
    Effects ? Effects.push(c) : updateComputation(c);
  }
  function createMemo(fn, value, options) {
    options = options ? Object.assign({}, signalOptions, options) : signalOptions;
    const c = createComputation(fn, value, true, 0);
    c.observers = null;
    c.observerSlots = null;
    c.comparator = options.equals || undefined;
    if (Scheduler && Transition && Transition.running) {
      c.tState = STALE;
      Updates.push(c);
    } else
      updateComputation(c);
    return readSignal.bind(c);
  }
  function batch(fn) {
    return runUpdates(fn, false);
  }
  function untrack(fn) {
    if (!ExternalSourceConfig && Listener === null)
      return fn();
    const listener = Listener;
    Listener = null;
    try {
      if (ExternalSourceConfig)
        return ExternalSourceConfig.untrack(fn);
      return fn();
    } finally {
      Listener = listener;
    }
  }
  function onMount(fn) {
    createEffect(() => untrack(fn));
  }
  function onCleanup(fn) {
    if (Owner === null)
      ;
    else if (Owner.cleanups === null)
      Owner.cleanups = [fn];
    else
      Owner.cleanups.push(fn);
    return fn;
  }
  function catchError(fn, handler) {
    ERROR || (ERROR = Symbol("error"));
    Owner = createComputation(undefined, undefined, true);
    Owner.context = {
      ...Owner.context,
      [ERROR]: [handler]
    };
    if (Transition && Transition.running)
      Transition.sources.add(Owner);
    try {
      return fn();
    } catch (err) {
      handleError(err);
    } finally {
      Owner = Owner.owner;
    }
  }
  function getOwner() {
    return Owner;
  }
  function runWithOwner(o, fn) {
    const prev = Owner;
    const prevListener = Listener;
    Owner = o;
    Listener = null;
    try {
      return runUpdates(fn, true);
    } catch (err) {
      handleError(err);
    } finally {
      Owner = prev;
      Listener = prevListener;
    }
  }
  function startTransition(fn) {
    if (Transition && Transition.running) {
      fn();
      return Transition.done;
    }
    const l = Listener;
    const o = Owner;
    return Promise.resolve().then(() => {
      Listener = l;
      Owner = o;
      let t;
      if (Scheduler || SuspenseContext) {
        t = Transition || (Transition = {
          sources: new Set,
          effects: [],
          promises: new Set,
          disposed: new Set,
          queue: new Set,
          running: true
        });
        t.done || (t.done = new Promise((res) => t.resolve = res));
        t.running = true;
      }
      runUpdates(fn, false);
      Listener = Owner = null;
      return t ? t.done : undefined;
    });
  }
  var [transPending, setTransPending] = /* @__PURE__ */ createSignal(false);
  function createContext(defaultValue, options) {
    const id = Symbol("context");
    return {
      id,
      Provider: createProvider(id),
      defaultValue
    };
  }
  function useContext(context) {
    let value;
    return Owner && Owner.context && (value = Owner.context[context.id]) !== undefined ? value : context.defaultValue;
  }
  function children(fn) {
    const children = createMemo(fn);
    const memo = createMemo(() => resolveChildren(children()));
    memo.toArray = () => {
      const c = memo();
      return Array.isArray(c) ? c : c != null ? [c] : [];
    };
    return memo;
  }
  var SuspenseContext;
  function readSignal() {
    const runningTransition = Transition && Transition.running;
    if (this.sources && (runningTransition ? this.tState : this.state)) {
      if ((runningTransition ? this.tState : this.state) === STALE)
        updateComputation(this);
      else {
        const updates = Updates;
        Updates = null;
        runUpdates(() => lookUpstream(this), false);
        Updates = updates;
      }
    }
    if (Listener) {
      const observers = this.observers;
      if (!observers || observers[observers.length - 1] !== Listener) {
        const sSlot = observers ? observers.length : 0;
        if (!Listener.sources) {
          Listener.sources = [this];
          Listener.sourceSlots = [sSlot];
        } else {
          Listener.sources.push(this);
          Listener.sourceSlots.push(sSlot);
        }
        if (!observers) {
          this.observers = [Listener];
          this.observerSlots = [Listener.sources.length - 1];
        } else {
          observers.push(Listener);
          this.observerSlots.push(Listener.sources.length - 1);
        }
      }
    }
    if (runningTransition && Transition.sources.has(this))
      return this.tValue;
    return this.value;
  }
  function writeSignal(node, value, isComp) {
    let current = Transition && Transition.running && Transition.sources.has(node) ? node.tValue : node.value;
    if (!node.comparator || !node.comparator(current, value)) {
      if (Transition) {
        const TransitionRunning = Transition.running;
        if (TransitionRunning || !isComp && Transition.sources.has(node)) {
          Transition.sources.add(node);
          node.tValue = value;
        }
        if (!TransitionRunning)
          node.value = value;
      } else
        node.value = value;
      if (node.observers && node.observers.length) {
        runUpdates(() => {
          for (let i = 0;i < node.observers.length; i += 1) {
            const o = node.observers[i];
            const TransitionRunning = Transition && Transition.running;
            if (TransitionRunning && Transition.disposed.has(o))
              continue;
            if (TransitionRunning ? !o.tState : !o.state) {
              if (o.pure)
                Updates.push(o);
              else
                Effects.push(o);
              if (o.observers)
                markDownstream(o);
            }
            if (!TransitionRunning)
              o.state = STALE;
            else
              o.tState = STALE;
          }
          if (Updates.length > 1e6) {
            Updates = [];
            if (IS_DEV)
              ;
            throw new Error;
          }
        }, false);
      }
    }
    return value;
  }
  function updateComputation(node) {
    if (!node.fn)
      return;
    cleanNode(node);
    const time = ExecCount;
    runComputation(node, Transition && Transition.running && Transition.sources.has(node) ? node.tValue : node.value, time);
    if (Transition && !Transition.running && Transition.sources.has(node)) {
      queueMicrotask(() => {
        runUpdates(() => {
          Transition && (Transition.running = true);
          Listener = Owner = node;
          runComputation(node, node.tValue, time);
          Listener = Owner = null;
        }, false);
      });
    }
  }
  function runComputation(node, value, time) {
    let nextValue;
    const owner = Owner, listener = Listener;
    Listener = Owner = node;
    try {
      nextValue = node.fn(value);
    } catch (err) {
      if (node.pure) {
        if (Transition && Transition.running) {
          node.tState = STALE;
          node.tOwned && node.tOwned.forEach(cleanNode);
          node.tOwned = undefined;
        } else {
          node.state = STALE;
          node.owned && node.owned.forEach(cleanNode);
          node.owned = null;
        }
      }
      node.updatedAt = time + 1;
      return handleError(err);
    } finally {
      Listener = listener;
      Owner = owner;
    }
    if (!node.updatedAt || node.updatedAt <= time) {
      if (node.updatedAt != null && "observers" in node) {
        writeSignal(node, nextValue, true);
      } else if (Transition && Transition.running && node.pure) {
        if (!Transition.sources.has(node))
          node.value = nextValue;
        Transition.sources.add(node);
        node.tValue = nextValue;
      } else
        node.value = nextValue;
      node.updatedAt = time;
    }
  }
  function createComputation(fn, init, pure, state = STALE, options) {
    const c = {
      fn,
      state,
      updatedAt: null,
      owned: null,
      sources: null,
      sourceSlots: null,
      cleanups: null,
      value: init,
      owner: Owner,
      context: Owner ? Owner.context : null,
      pure
    };
    if (Transition && Transition.running) {
      c.state = 0;
      c.tState = state;
    }
    if (Owner === null)
      ;
    else if (Owner !== UNOWNED) {
      if (Transition && Transition.running && Owner.pure) {
        if (!Owner.tOwned)
          Owner.tOwned = [c];
        else
          Owner.tOwned.push(c);
      } else {
        if (!Owner.owned)
          Owner.owned = [c];
        else
          Owner.owned.push(c);
      }
    }
    if (ExternalSourceConfig && c.fn) {
      const sourceFn = c.fn;
      const [track, trigger] = createSignal(undefined, {
        equals: false
      });
      const ordinary = ExternalSourceConfig.factory(sourceFn, trigger);
      onCleanup(() => ordinary.dispose());
      let inTransition;
      const triggerInTransition = () => startTransition(trigger).then(() => {
        if (inTransition) {
          inTransition.dispose();
          inTransition = undefined;
        }
      });
      c.fn = (x) => {
        track();
        if (Transition && Transition.running) {
          if (!inTransition)
            inTransition = ExternalSourceConfig.factory(sourceFn, triggerInTransition);
          return inTransition.track(x);
        }
        return ordinary.track(x);
      };
    }
    return c;
  }
  function runTop(node) {
    const runningTransition = Transition && Transition.running;
    if ((runningTransition ? node.tState : node.state) === 0)
      return;
    if ((runningTransition ? node.tState : node.state) === PENDING)
      return lookUpstream(node);
    if (node.suspense && untrack(node.suspense.inFallback))
      return node.suspense.effects.push(node);
    const ancestors = [node];
    while ((node = node.owner) && (!node.updatedAt || node.updatedAt < ExecCount)) {
      if (runningTransition && Transition.disposed.has(node))
        return;
      if (runningTransition ? node.tState : node.state)
        ancestors.push(node);
    }
    for (let i = ancestors.length - 1;i >= 0; i--) {
      node = ancestors[i];
      if (runningTransition) {
        let top = node, prev = ancestors[i + 1];
        while ((top = top.owner) && top !== prev) {
          if (Transition.disposed.has(top))
            return;
        }
      }
      if ((runningTransition ? node.tState : node.state) === STALE) {
        updateComputation(node);
      } else if ((runningTransition ? node.tState : node.state) === PENDING) {
        const updates = Updates;
        Updates = null;
        runUpdates(() => lookUpstream(node, ancestors[0]), false);
        Updates = updates;
      }
    }
  }
  function runUpdates(fn, init) {
    if (Updates)
      return fn();
    let wait = false;
    if (!init)
      Updates = [];
    if (Effects)
      wait = true;
    else
      Effects = [];
    ExecCount++;
    try {
      const res = fn();
      completeUpdates(wait);
      return res;
    } catch (err) {
      if (!wait)
        Effects = null;
      Updates = null;
      handleError(err);
    }
  }
  function completeUpdates(wait) {
    if (Updates) {
      if (Scheduler && Transition && Transition.running)
        scheduleQueue(Updates);
      else
        runQueue(Updates);
      Updates = null;
    }
    if (wait)
      return;
    let res;
    if (Transition) {
      if (!Transition.promises.size && !Transition.queue.size) {
        const sources = Transition.sources;
        const disposed = Transition.disposed;
        Effects.push.apply(Effects, Transition.effects);
        res = Transition.resolve;
        for (const e of Effects) {
          "tState" in e && (e.state = e.tState);
          delete e.tState;
        }
        Transition = null;
        runUpdates(() => {
          for (const d of disposed)
            cleanNode(d);
          for (const v of sources) {
            v.value = v.tValue;
            if (v.owned) {
              for (let i = 0, len = v.owned.length;i < len; i++)
                cleanNode(v.owned[i]);
            }
            if (v.tOwned)
              v.owned = v.tOwned;
            delete v.tValue;
            delete v.tOwned;
            v.tState = 0;
          }
          setTransPending(false);
        }, false);
      } else if (Transition.running) {
        Transition.running = false;
        Transition.effects.push.apply(Transition.effects, Effects);
        Effects = null;
        setTransPending(true);
        return;
      }
    }
    const e = Effects;
    Effects = null;
    if (e.length)
      runUpdates(() => runEffects(e), false);
    if (res)
      res();
  }
  function runQueue(queue) {
    for (let i = 0;i < queue.length; i++)
      runTop(queue[i]);
  }
  function scheduleQueue(queue) {
    for (let i = 0;i < queue.length; i++) {
      const item = queue[i];
      const tasks = Transition.queue;
      if (!tasks.has(item)) {
        tasks.add(item);
        Scheduler(() => {
          tasks.delete(item);
          runUpdates(() => {
            Transition.running = true;
            runTop(item);
          }, false);
          Transition && (Transition.running = false);
        });
      }
    }
  }
  function runUserEffects(queue) {
    let i, userLength = 0;
    for (i = 0;i < queue.length; i++) {
      const e = queue[i];
      if (!e.user)
        runTop(e);
      else
        queue[userLength++] = e;
    }
    if (sharedConfig.context) {
      if (sharedConfig.count) {
        sharedConfig.effects || (sharedConfig.effects = []);
        sharedConfig.effects.push(...queue.slice(0, userLength));
        return;
      }
      setHydrateContext();
    }
    if (sharedConfig.effects && (sharedConfig.done || !sharedConfig.count)) {
      queue = [...sharedConfig.effects, ...queue];
      userLength += sharedConfig.effects.length;
      delete sharedConfig.effects;
    }
    for (i = 0;i < userLength; i++)
      runTop(queue[i]);
  }
  function lookUpstream(node, ignore) {
    const runningTransition = Transition && Transition.running;
    if (runningTransition)
      node.tState = 0;
    else
      node.state = 0;
    for (let i = 0;i < node.sources.length; i += 1) {
      const source = node.sources[i];
      if (source.sources) {
        const state = runningTransition ? source.tState : source.state;
        if (state === STALE) {
          if (source !== ignore && (!source.updatedAt || source.updatedAt < ExecCount))
            runTop(source);
        } else if (state === PENDING)
          lookUpstream(source, ignore);
      }
    }
  }
  function markDownstream(node) {
    const runningTransition = Transition && Transition.running;
    for (let i = 0;i < node.observers.length; i += 1) {
      const o = node.observers[i];
      if (runningTransition ? !o.tState : !o.state) {
        if (runningTransition)
          o.tState = PENDING;
        else
          o.state = PENDING;
        if (o.pure)
          Updates.push(o);
        else
          Effects.push(o);
        o.observers && markDownstream(o);
      }
    }
  }
  function cleanNode(node) {
    let i;
    if (node.sources) {
      while (node.sources.length) {
        const source = node.sources.pop(), index = node.sourceSlots.pop(), obs = source.observers;
        if (obs && obs.length) {
          const n = obs.pop(), s = source.observerSlots.pop();
          if (index < obs.length) {
            n.sourceSlots[s] = index;
            obs[index] = n;
            source.observerSlots[index] = s;
          }
        }
      }
    }
    if (node.tOwned) {
      for (i = node.tOwned.length - 1;i >= 0; i--)
        cleanNode(node.tOwned[i]);
      delete node.tOwned;
    }
    if (Transition && Transition.running && node.pure) {
      reset(node, true);
    } else if (node.owned) {
      for (i = node.owned.length - 1;i >= 0; i--)
        cleanNode(node.owned[i]);
      node.owned = null;
    }
    if (node.cleanups) {
      for (i = node.cleanups.length - 1;i >= 0; i--)
        node.cleanups[i]();
      node.cleanups = null;
    }
    if (Transition && Transition.running)
      node.tState = 0;
    else
      node.state = 0;
  }
  function reset(node, top) {
    if (!top) {
      node.tState = 0;
      Transition.disposed.add(node);
    }
    if (node.owned) {
      for (let i = 0;i < node.owned.length; i++)
        reset(node.owned[i]);
    }
  }
  function castError(err) {
    if (err instanceof Error)
      return err;
    return new Error(typeof err === "string" ? err : "Unknown error", {
      cause: err
    });
  }
  function runErrors(err, fns, owner) {
    try {
      for (const f of fns)
        f(err);
    } catch (e) {
      handleError(e, owner && owner.owner || null);
    }
  }
  function handleError(err, owner = Owner) {
    const fns = ERROR && owner && owner.context && owner.context[ERROR];
    const error = castError(err);
    if (!fns)
      throw error;
    if (Effects)
      Effects.push({
        fn() {
          runErrors(error, fns, owner);
        },
        state: STALE
      });
    else
      runErrors(error, fns, owner);
  }
  function resolveChildren(children) {
    if (typeof children === "function" && !children.length)
      return resolveChildren(children());
    if (Array.isArray(children)) {
      const results = [];
      for (let i = 0;i < children.length; i++) {
        const result = resolveChildren(children[i]);
        if (Array.isArray(result)) {
          if (result.length < 32768)
            results.push.apply(results, result);
          else
            for (let j = 0;j < result.length; j++)
              results.push(result[j]);
        } else {
          results.push(result);
        }
      }
      return results;
    }
    return children;
  }
  function createProvider(id, options) {
    return function provider(props) {
      let res;
      createRenderEffect(() => res = untrack(() => {
        Owner.context = {
          ...Owner.context,
          [id]: props.value
        };
        return children(() => props.children);
      }), undefined);
      return res;
    };
  }
  var FALLBACK = Symbol("fallback");
  function dispose(d) {
    for (let i = 0;i < d.length; i++)
      d[i]();
  }
  function mapArray(list, mapFn, options = {}) {
    let items = [], mapped = [], disposers = [], len = 0, indexes = mapFn.length > 1 ? [] : null;
    onCleanup(() => dispose(disposers));
    return () => {
      let newItems = list() || [], newLen = newItems.length, i, j;
      newItems[$TRACK];
      return untrack(() => {
        let newIndices, newIndicesNext, temp, tempdisposers, tempIndexes, start, end, newEnd, item;
        if (newLen === 0) {
          if (len !== 0) {
            dispose(disposers);
            disposers = [];
            items = [];
            mapped = [];
            len = 0;
            indexes && (indexes = []);
          }
          if (options.fallback) {
            items = [FALLBACK];
            mapped[0] = createRoot((disposer) => {
              disposers[0] = disposer;
              return options.fallback();
            });
            len = 1;
          }
        } else if (len === 0) {
          mapped = new Array(newLen);
          for (j = 0;j < newLen; j++) {
            items[j] = newItems[j];
            mapped[j] = createRoot(mapper);
          }
          len = newLen;
        } else {
          temp = new Array(newLen);
          tempdisposers = new Array(newLen);
          indexes && (tempIndexes = new Array(newLen));
          for (start = 0, end = Math.min(len, newLen);start < end && items[start] === newItems[start]; start++)
            ;
          for (end = len - 1, newEnd = newLen - 1;end >= start && newEnd >= start && items[end] === newItems[newEnd]; end--, newEnd--) {
            temp[newEnd] = mapped[end];
            tempdisposers[newEnd] = disposers[end];
            indexes && (tempIndexes[newEnd] = indexes[end]);
          }
          newIndices = new Map;
          newIndicesNext = new Array(newEnd + 1);
          for (j = newEnd;j >= start; j--) {
            item = newItems[j];
            i = newIndices.get(item);
            newIndicesNext[j] = i === undefined ? -1 : i;
            newIndices.set(item, j);
          }
          for (i = start;i <= end; i++) {
            item = items[i];
            j = newIndices.get(item);
            if (j !== undefined && j !== -1) {
              temp[j] = mapped[i];
              tempdisposers[j] = disposers[i];
              indexes && (tempIndexes[j] = indexes[i]);
              j = newIndicesNext[j];
              newIndices.set(item, j);
            } else
              disposers[i]();
          }
          for (j = start;j < newLen; j++) {
            if (j in temp) {
              mapped[j] = temp[j];
              disposers[j] = tempdisposers[j];
              if (indexes) {
                indexes[j] = tempIndexes[j];
                indexes[j](j);
              }
            } else
              mapped[j] = createRoot(mapper);
          }
          mapped = mapped.slice(0, len = newLen);
          items = newItems.slice(0);
        }
        return mapped;
      });
      function mapper(disposer) {
        disposers[j] = disposer;
        if (indexes) {
          const [s, set] = createSignal(j);
          indexes[j] = set;
          return mapFn(newItems[j], s);
        }
        return mapFn(newItems[j]);
      }
    };
  }
  var hydrationEnabled = false;
  function createComponent(Comp, props) {
    if (hydrationEnabled) {
      if (sharedConfig.context) {
        const c = sharedConfig.context;
        setHydrateContext(nextHydrateContext());
        const r = untrack(() => Comp(props || {}));
        setHydrateContext(c);
        return r;
      }
    }
    return untrack(() => Comp(props || {}));
  }
  function trueFn() {
    return true;
  }
  var propTraps = {
    get(_, property, receiver) {
      if (property === $PROXY)
        return receiver;
      return _.get(property);
    },
    has(_, property) {
      if (property === $PROXY)
        return true;
      return _.has(property);
    },
    set: trueFn,
    deleteProperty: trueFn,
    getOwnPropertyDescriptor(_, property) {
      return {
        configurable: true,
        enumerable: true,
        get() {
          return _.get(property);
        },
        set: trueFn,
        deleteProperty: trueFn
      };
    },
    ownKeys(_) {
      return _.keys();
    }
  };
  function resolveSource(s) {
    return !(s = typeof s === "function" ? s() : s) ? {} : s;
  }
  function resolveSources() {
    for (let i = 0, length = this.length;i < length; ++i) {
      const v = this[i]();
      if (v !== undefined)
        return v;
    }
  }
  function mergeProps(...sources) {
    let proxy = false;
    for (let i = 0;i < sources.length; i++) {
      const s = sources[i];
      proxy = proxy || !!s && $PROXY in s;
      sources[i] = typeof s === "function" ? (proxy = true, createMemo(s)) : s;
    }
    if (SUPPORTS_PROXY && proxy) {
      return new Proxy({
        get(property) {
          for (let i = sources.length - 1;i >= 0; i--) {
            const v = resolveSource(sources[i])[property];
            if (v !== undefined)
              return v;
          }
        },
        has(property) {
          for (let i = sources.length - 1;i >= 0; i--) {
            if (property in resolveSource(sources[i]))
              return true;
          }
          return false;
        },
        keys() {
          const keys = [];
          for (let i = 0;i < sources.length; i++)
            keys.push(...Object.keys(resolveSource(sources[i])));
          return [...new Set(keys)];
        }
      }, propTraps);
    }
    const sourcesMap = {};
    const defined = Object.create(null);
    for (let i = sources.length - 1;i >= 0; i--) {
      const source = sources[i];
      if (!source)
        continue;
      const sourceKeys = Object.getOwnPropertyNames(source);
      for (let i = sourceKeys.length - 1;i >= 0; i--) {
        const key = sourceKeys[i];
        if (key === "__proto__" || key === "constructor")
          continue;
        const desc = Object.getOwnPropertyDescriptor(source, key);
        if (!defined[key]) {
          defined[key] = desc.get ? {
            enumerable: true,
            configurable: true,
            get: resolveSources.bind(sourcesMap[key] = [desc.get.bind(source)])
          } : desc.value !== undefined ? desc : undefined;
        } else {
          const sources = sourcesMap[key];
          if (sources) {
            if (desc.get)
              sources.push(desc.get.bind(source));
            else if (desc.value !== undefined)
              sources.push(() => desc.value);
          }
        }
      }
    }
    const target = {};
    const definedKeys = Object.keys(defined);
    for (let i = definedKeys.length - 1;i >= 0; i--) {
      const key = definedKeys[i], desc = defined[key];
      if (desc && desc.get)
        Object.defineProperty(target, key, desc);
      else
        target[key] = desc ? desc.value : undefined;
    }
    return target;
  }
  var narrowedError = (name) => `Stale read from <${name}>.`;
  function For(props) {
    const fallback = "fallback" in props && {
      fallback: () => props.fallback
    };
    return createMemo(mapArray(() => props.each, props.children, fallback || undefined));
  }
  function Show(props) {
    const keyed = props.keyed;
    const conditionValue = createMemo(() => props.when, undefined, undefined);
    const condition = keyed ? conditionValue : createMemo(conditionValue, undefined, {
      equals: (a, b) => !a === !b
    });
    return createMemo(() => {
      const c = condition();
      if (c) {
        const child = props.children;
        const fn = typeof child === "function" && child.length > 0;
        return fn ? untrack(() => child(keyed ? c : () => {
          if (!untrack(condition))
            throw narrowedError("Show");
          return conditionValue();
        })) : child;
      }
      return props.fallback;
    }, undefined, undefined);
  }

  // ../../node_modules/solid-js/universal/dist/universal.js
  var memo = (fn) => createMemo(() => fn());
  function createRenderer$1({
    createElement,
    createTextNode,
    isTextNode,
    replaceText,
    insertNode,
    removeNode,
    setProperty,
    getParentNode,
    getFirstChild,
    getNextSibling
  }) {
    function insert(parent, accessor, marker, initial) {
      if (marker !== undefined && !initial)
        initial = [];
      if (typeof accessor !== "function")
        return insertExpression(parent, accessor, initial, marker);
      createRenderEffect((current) => insertExpression(parent, accessor(), current, marker), initial);
    }
    function insertExpression(parent, value, current, marker, unwrapArray) {
      while (typeof current === "function")
        current = current();
      if (value === current)
        return current;
      const t = typeof value, multi = marker !== undefined;
      if (t === "string" || t === "number") {
        if (t === "number")
          value = value.toString();
        if (multi) {
          let node = current[0];
          if (node && isTextNode(node)) {
            replaceText(node, value);
          } else
            node = createTextNode(value);
          current = cleanChildren(parent, current, marker, node);
        } else {
          if (current !== "" && typeof current === "string") {
            replaceText(getFirstChild(parent), current = value);
          } else {
            cleanChildren(parent, current, marker, createTextNode(value));
            current = value;
          }
        }
      } else if (value == null || t === "boolean") {
        current = cleanChildren(parent, current, marker);
      } else if (t === "function") {
        createRenderEffect(() => {
          let v = value();
          while (typeof v === "function")
            v = v();
          current = insertExpression(parent, v, current, marker);
        });
        return () => current;
      } else if (Array.isArray(value)) {
        const array = [];
        if (normalizeIncomingArray(array, value, unwrapArray)) {
          createRenderEffect(() => current = insertExpression(parent, array, current, marker, true));
          return () => current;
        }
        if (array.length === 0) {
          const replacement = cleanChildren(parent, current, marker);
          if (multi)
            return current = replacement;
        } else {
          if (Array.isArray(current)) {
            if (current.length === 0) {
              appendNodes(parent, array, marker);
            } else
              reconcileArrays(parent, current, array);
          } else if (current == null || current === "") {
            appendNodes(parent, array);
          } else {
            reconcileArrays(parent, multi && current || [getFirstChild(parent)], array);
          }
        }
        current = array;
      } else {
        if (Array.isArray(current)) {
          if (multi)
            return current = cleanChildren(parent, current, marker, value);
          cleanChildren(parent, current, null, value);
        } else if (current == null || current === "" || !getFirstChild(parent)) {
          insertNode(parent, value);
        } else
          replaceNode(parent, value, getFirstChild(parent));
        current = value;
      }
      return current;
    }
    function normalizeIncomingArray(normalized, array, unwrap) {
      let dynamic = false;
      for (let i = 0, len = array.length;i < len; i++) {
        let item = array[i], t;
        if (item == null || item === true || item === false)
          ;
        else if (Array.isArray(item)) {
          dynamic = normalizeIncomingArray(normalized, item) || dynamic;
        } else if ((t = typeof item) === "string" || t === "number") {
          normalized.push(createTextNode(item));
        } else if (t === "function") {
          if (unwrap) {
            while (typeof item === "function")
              item = item();
            dynamic = normalizeIncomingArray(normalized, Array.isArray(item) ? item : [item]) || dynamic;
          } else {
            normalized.push(item);
            dynamic = true;
          }
        } else
          normalized.push(item);
      }
      return dynamic;
    }
    function reconcileArrays(parentNode, a, b) {
      let bLength = b.length, aEnd = a.length, bEnd = bLength, aStart = 0, bStart = 0, after = getNextSibling(a[aEnd - 1]), map = null;
      while (aStart < aEnd || bStart < bEnd) {
        if (a[aStart] === b[bStart]) {
          aStart++;
          bStart++;
          continue;
        }
        while (a[aEnd - 1] === b[bEnd - 1]) {
          aEnd--;
          bEnd--;
        }
        if (aEnd === aStart) {
          const node = bEnd < bLength ? bStart ? getNextSibling(b[bStart - 1]) : b[bEnd - bStart] : after;
          while (bStart < bEnd)
            insertNode(parentNode, b[bStart++], node);
        } else if (bEnd === bStart) {
          while (aStart < aEnd) {
            if (!map || !map.has(a[aStart]))
              removeNode(parentNode, a[aStart]);
            aStart++;
          }
        } else if (a[aStart] === b[bEnd - 1] && b[bStart] === a[aEnd - 1]) {
          const node = getNextSibling(a[--aEnd]);
          insertNode(parentNode, b[bStart++], getNextSibling(a[aStart++]));
          insertNode(parentNode, b[--bEnd], node);
          a[aEnd] = b[bEnd];
        } else {
          if (!map) {
            map = new Map;
            let i = bStart;
            while (i < bEnd)
              map.set(b[i], i++);
          }
          const index = map.get(a[aStart]);
          if (index != null) {
            if (bStart < index && index < bEnd) {
              let i = aStart, sequence = 1, t;
              while (++i < aEnd && i < bEnd) {
                if ((t = map.get(a[i])) == null || t !== index + sequence)
                  break;
                sequence++;
              }
              if (sequence > index - bStart) {
                const node = a[aStart];
                while (bStart < index)
                  insertNode(parentNode, b[bStart++], node);
              } else
                replaceNode(parentNode, b[bStart++], a[aStart++]);
            } else
              aStart++;
          } else
            removeNode(parentNode, a[aStart++]);
        }
      }
    }
    function cleanChildren(parent, current, marker, replacement) {
      if (marker === undefined) {
        let removed;
        while (removed = getFirstChild(parent))
          removeNode(parent, removed);
        replacement && insertNode(parent, replacement);
        return "";
      }
      const node = replacement || createTextNode("");
      if (current.length) {
        let inserted = false;
        for (let i = current.length - 1;i >= 0; i--) {
          const el = current[i];
          if (node !== el) {
            const isParent = getParentNode(el) === parent;
            if (!inserted && !i)
              isParent ? replaceNode(parent, node, el) : insertNode(parent, node, marker);
            else
              isParent && removeNode(parent, el);
          } else
            inserted = true;
        }
      } else
        insertNode(parent, node, marker);
      return [node];
    }
    function appendNodes(parent, array, marker) {
      for (let i = 0, len = array.length;i < len; i++)
        insertNode(parent, array[i], marker);
    }
    function replaceNode(parent, newNode, oldNode) {
      insertNode(parent, newNode, oldNode);
      removeNode(parent, oldNode);
    }
    function spreadExpression(node, props, prevProps = {}, skipChildren) {
      props || (props = {});
      if (!skipChildren) {
        createRenderEffect(() => prevProps.children = insertExpression(node, props.children, prevProps.children));
      }
      createRenderEffect(() => props.ref && props.ref(node));
      createRenderEffect(() => {
        for (const prop in props) {
          if (prop === "children" || prop === "ref")
            continue;
          const value = props[prop];
          if (value === prevProps[prop])
            continue;
          setProperty(node, prop, value, prevProps[prop]);
          prevProps[prop] = value;
        }
      });
      return prevProps;
    }
    return {
      render(code, element) {
        let disposer;
        createRoot((dispose) => {
          disposer = dispose;
          insert(element, code());
        });
        return disposer;
      },
      insert,
      spread(node, accessor, skipChildren) {
        if (typeof accessor === "function") {
          createRenderEffect((current) => spreadExpression(node, accessor(), current, skipChildren));
        } else
          spreadExpression(node, accessor, undefined, skipChildren);
      },
      createElement,
      createTextNode,
      insertNode,
      setProp(node, name, value, prev) {
        setProperty(node, name, value, prev);
        return value;
      },
      mergeProps,
      effect: createRenderEffect,
      memo,
      createComponent,
      use(fn, element, arg) {
        return untrack(() => fn(element, arg));
      }
    };
  }
  function createRenderer(options) {
    const renderer = createRenderer$1(options);
    renderer.mergeProps = mergeProps;
    return renderer;
  }

  // ../../framework/src/solid-row.ts
  var RowContext = createContext();
  var nodeRows = new WeakMap;
  function captureNodeRow(node) {
    const row = useContext(RowContext);
    if (row)
      nodeRows.set(node, row);
  }
  function nodeRow(node) {
    return nodeRows.get(node);
  }
  function snapshotValue(value, copies = new Map) {
    if (!value || typeof value !== "object")
      return value;
    if (copies.has(value))
      return copies.get(value);
    if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
      return value;
    const copy = Array.isArray(value) ? [] : Object.create(Object.getPrototypeOf(value));
    copies.set(value, copy);
    for (const key of Object.keys(value))
      copy[key] = snapshotValue(value[key], copies);
    return copy;
  }
  function withRowSnapshot(row, invoke) {
    if (!row) {
      invoke();
      return;
    }
    const chain = [];
    for (let current = row;current; current = current.parent)
      chain.unshift(current);
    const previous = chain.map((context) => context.snapshot);
    try {
      for (const context of chain) {
        const resolved = context.resolve();
        if (!resolved)
          return;
        context.snapshot = {
          item: snapshotValue(resolved.item),
          index: resolved.index
        };
      }
      invoke();
    } finally {
      for (let i = 0;i < chain.length; i++)
        chain[i].snapshot = previous[i];
    }
  }

  // ../../contracts/spec/binding-generation.ts
  var POCKET_BINDING_GENERATION = 12;

  // ../../contracts/spec/spec.ts
  var SCREEN_W = 480;
  var SCREEN_H = 272;
  var NODE_TYPE = {
    view: 0,
    text: 1,
    image: 2
  };
  var ROOT_ID = 1;
  var STYLE_ID_NONE = -1;
  var PROP = {
    width: 1,
    height: 2,
    minW: 3,
    minH: 4,
    maxW: 5,
    maxH: 6,
    paddingT: 8,
    paddingR: 9,
    paddingB: 10,
    paddingL: 11,
    marginT: 12,
    marginR: 13,
    marginB: 14,
    marginL: 15,
    gap: 16,
    flexDir: 17,
    justify: 18,
    align: 19,
    grow: 20,
    shrink: 21,
    basis: 22,
    flexWrap: 23,
    posType: 24,
    insetT: 25,
    insetR: 26,
    insetB: 27,
    insetL: 28,
    display: 29,
    overflow: 30,
    zIndex: 31,
    hitPass: 32,
    contain: 33,
    bgColor: 64,
    gradFrom: 65,
    gradTo: 66,
    gradDir: 67,
    radius: 68,
    opacity: 69,
    borderColor: 70,
    borderWidth: 71,
    shadow: 72,
    bevelOuterLight: 77,
    bevelOuterDark: 78,
    bevelInnerLight: 79,
    bevelInnerDark: 80,
    bevelWidth: 81,
    gradVia: 82,
    gradViaPos: 83,
    cursor: 84,
    textColor: 96,
    fontSlot: 97,
    textAlign: 98,
    lineHeight: 99,
    tracking: 100,
    textWrap: 101,
    translateX: 128,
    translateY: 129,
    scale: 130,
    rotate: 131,
    scaleX: 132,
    scaleY: 133,
    originX: 134,
    originY: 135,
    rotateX: 136,
    rotateY: 137,
    translateZ: 138,
    perspective: 139,
    arcStart: 140,
    arcSweep: 141,
    arcWidth: 142,
    skewX: 143
  };
  var ANIMATABLE = [
    "width",
    "height",
    "paddingT",
    "paddingR",
    "paddingB",
    "paddingL",
    "marginT",
    "marginR",
    "marginB",
    "marginL",
    "gap",
    "basis",
    "insetT",
    "insetR",
    "insetB",
    "insetL",
    "bgColor",
    "gradFrom",
    "gradTo",
    "radius",
    "opacity",
    "borderColor",
    "borderWidth",
    "textColor",
    "lineHeight",
    "tracking",
    "translateX",
    "translateY",
    "scale",
    "rotate",
    "scaleX",
    "scaleY",
    "rotateX",
    "rotateY",
    "translateZ",
    "arcStart",
    "arcSweep",
    "arcWidth",
    "skewX"
  ];
  function animBit(prop) {
    return ANIMATABLE.indexOf(prop);
  }
  var VALUE_KIND = {
    f32: 0,
    color: 1,
    int: 2
  };
  var PROP_VALUE_KIND = {
    width: VALUE_KIND.f32,
    height: VALUE_KIND.f32,
    minW: VALUE_KIND.f32,
    minH: VALUE_KIND.f32,
    maxW: VALUE_KIND.f32,
    maxH: VALUE_KIND.f32,
    paddingT: VALUE_KIND.f32,
    paddingR: VALUE_KIND.f32,
    paddingB: VALUE_KIND.f32,
    paddingL: VALUE_KIND.f32,
    marginT: VALUE_KIND.f32,
    marginR: VALUE_KIND.f32,
    marginB: VALUE_KIND.f32,
    marginL: VALUE_KIND.f32,
    gap: VALUE_KIND.f32,
    flexDir: VALUE_KIND.int,
    justify: VALUE_KIND.int,
    align: VALUE_KIND.int,
    grow: VALUE_KIND.f32,
    shrink: VALUE_KIND.f32,
    basis: VALUE_KIND.f32,
    flexWrap: VALUE_KIND.int,
    posType: VALUE_KIND.int,
    insetT: VALUE_KIND.f32,
    insetR: VALUE_KIND.f32,
    insetB: VALUE_KIND.f32,
    insetL: VALUE_KIND.f32,
    display: VALUE_KIND.int,
    overflow: VALUE_KIND.int,
    zIndex: VALUE_KIND.int,
    hitPass: VALUE_KIND.int,
    contain: VALUE_KIND.int,
    bgColor: VALUE_KIND.color,
    gradFrom: VALUE_KIND.color,
    gradTo: VALUE_KIND.color,
    gradDir: VALUE_KIND.int,
    radius: VALUE_KIND.f32,
    opacity: VALUE_KIND.f32,
    borderColor: VALUE_KIND.color,
    borderWidth: VALUE_KIND.f32,
    shadow: VALUE_KIND.int,
    bevelOuterLight: VALUE_KIND.color,
    bevelOuterDark: VALUE_KIND.color,
    bevelInnerLight: VALUE_KIND.color,
    bevelInnerDark: VALUE_KIND.color,
    bevelWidth: VALUE_KIND.f32,
    gradVia: VALUE_KIND.color,
    gradViaPos: VALUE_KIND.f32,
    cursor: VALUE_KIND.int,
    textColor: VALUE_KIND.color,
    fontSlot: VALUE_KIND.int,
    textAlign: VALUE_KIND.int,
    lineHeight: VALUE_KIND.f32,
    tracking: VALUE_KIND.f32,
    textWrap: VALUE_KIND.int,
    translateX: VALUE_KIND.f32,
    translateY: VALUE_KIND.f32,
    scale: VALUE_KIND.f32,
    rotate: VALUE_KIND.f32,
    scaleX: VALUE_KIND.f32,
    scaleY: VALUE_KIND.f32,
    originX: VALUE_KIND.f32,
    originY: VALUE_KIND.f32,
    rotateX: VALUE_KIND.f32,
    rotateY: VALUE_KIND.f32,
    translateZ: VALUE_KIND.f32,
    perspective: VALUE_KIND.f32,
    arcStart: VALUE_KIND.f32,
    arcSweep: VALUE_KIND.f32,
    arcWidth: VALUE_KIND.f32,
    skewX: VALUE_KIND.f32
  };
  var ENUMS = {
    FlexDir: {
      Row: 0,
      Col: 1
    },
    Cursor: {
      Inherit: 0,
      Default: 1,
      Pointer: 2,
      Text: 3,
      NotAllowed: 4
    },
    Justify: {
      Start: 0,
      Center: 1,
      End: 2,
      Between: 3,
      Around: 4
    },
    Align: {
      Start: 0,
      Center: 1,
      End: 2,
      Stretch: 3
    },
    PosType: {
      Relative: 0,
      Absolute: 1
    },
    Display: {
      Flex: 0,
      None: 1
    },
    Overflow: {
      Visible: 0,
      Hidden: 1
    },
    Contain: {
      None: 0,
      Strict: 1,
      Baked: 2
    },
    TextAlign: {
      Left: 0,
      Center: 1,
      Right: 2
    },
    GradDir: {
      ToTop: 0,
      ToBottom: 1,
      ToLeft: 2,
      ToRight: 3
    },
    Easing: {
      Linear: 0,
      EaseIn: 1,
      EaseOut: 2,
      EaseInOut: 3,
      OutBack: 4,
      Spring: 5,
      SpringBouncy: 6,
      CubicBezier: 7
    }
  };
  var PSM = {
    PSM_5650: 0,
    PSM_4444: 2,
    PSM_8888: 3,
    PSM_T8: 5
  };
  var IMG_FLAG_RLE = 1 << 0;
  var IMG_FLAG_LINEAR = 1 << 1;
  var TILESET_FLAG_RLE = 1 << 0;
  var TILESET_FLAG_LINEAR = 1 << 1;
  var SVC_IMG_MAX_BYTES = 128 * 1024;
  var STREAM_FLAG_ENDED = 1 << 0;
  var WIRE_MAX_PAYLOAD = 256 * 1024;
  var WIRE_SLOT_FLAG_RLE = 1 << 0;
  var WIRE_MARK_FLAG_ENDED = 1 << 0;
  var STYLE_VARIANT_BASE = 1 << 0;
  var STYLE_VARIANT_FOCUS = 1 << 1;
  var STYLE_VARIANT_ACTIVE = 1 << 2;
  var STYLE_HAS_TRANSITION = 1 << 3;
  var STYLE_HAS_ANIMATION = 1 << 4;
  var STYLE_VARIANT_HOVER = 1 << 5;
  var ANIM_FILL_BACKWARDS = 1 << 0;
  var ANIM_FILL_FORWARDS = 1 << 1;
  function abgr(r, g, b, a = 255) {
    return ((a & 255) << 24 | (b & 255) << 16 | (g & 255) << 8 | r & 255) >>> 0;
  }
  var FONT_MAGIC = 1095123780;
  var FONT_HEADER_SIZE = 16;
  var FONT_CMAP_ENTRY_SIZE = 8;
  var FONT_FLAG_BOLD = 1 << 0;
  var PAK_MAGIC = 1263551300;
  var PAK_VERSION = 1;
  var PAK_HEADER_SIZE = 32;
  var PAK_ENTRY_SIZE = 24;
  var BTN = {
    SELECT: 1,
    START: 8,
    UP: 16,
    RIGHT: 32,
    DOWN: 64,
    LEFT: 128,
    LTRIGGER: 256,
    RTRIGGER: 512,
    ZL: 1024,
    ZR: 2048,
    TRIANGLE: 4096,
    CIRCLE: 8192,
    CROSS: 16384,
    SQUARE: 32768
  };
  var ANALOG_CENTER = 32896;
  var FIXED_DT = 1 / 60;

  // ../../framework/src/host.ts
  function hostViewport(ops) {
    return ops.__viewport ?? null;
  }
  var viewportListeners = new Set;
  function publishViewport(w, h) {
    for (const listener of [...viewportListeners])
      listener(w, h);
  }
  function onViewport(listener) {
    viewportListeners.add(listener);
    return () => {
      viewportListeners.delete(listener);
    };
  }
  var current = null;
  function embeddedBuildHostContract() {
    const target = "web-app";
    const hostAbi = 12;
    if (hostAbi !== POCKET_BINDING_GENERATION)
      throw new Error(`PocketJS: bundle binding generation ${hostAbi} is unsupported; rebuild for ${POCKET_BINDING_GENERATION}`);
    return target ? {
      target,
      hostAbi
    } : null;
  }
  function assertNativeHostContract(ops, expected = embeddedBuildHostContract()) {
    const baked = 60;
    const declared = ops.__tickHz ?? 60;
    if (declared !== baked) {
      throw new Error(ops.__tickHz === undefined ? `PocketJS: this bundle bakes ${baked} Hz virtual time but the host declares no ui.__tickHz, ` + "which means the 60 Hz default — declare the rate before mount and drive the surface at it " + "(pocket_apple set_tick_rate before eval_bundle; PocketSurfaceView.tickRate)" : `PocketJS: tick-rate mismatch (bundle baked at ${baked} Hz, host drives ${declared} Hz) — ` + "a bundle only runs correctly at the rate it was built with (`--hz`), like glyphs at their density");
    }
    if (expected && expected.hostAbi !== POCKET_BINDING_GENERATION) {
      throw new Error(`PocketJS: native host ABI mismatch (bundle binding generation ${expected.hostAbi} is unsupported; rebuild for ${POCKET_BINDING_GENERATION})`);
    }
    if (ops.__hostAbi !== POCKET_BINDING_GENERATION) {
      throw new Error(`PocketJS: native host ABI mismatch (bundle=${POCKET_BINDING_GENERATION}, host=${ops.__hostAbi ?? "missing"}); rebuild the native host`);
    }
    if (!expected)
      return;
    if (typeof ops.__host !== "string") {
      throw new Error(`PocketJS: this bundle targets "${expected.target}" but the native host predates platform ` + "contracts — add __host/__hostAbi to its ui namespace (see framework/src/host.ts HostOps)");
    }
  }
  function detectHost(injected) {
    const native = globalThis.ui;
    const nativeMarked = native !== undefined && (typeof native.__host === "string" || native.__textures !== undefined);
    if (injected) {
      if (native !== undefined && injected === native && nativeMarked) {
        assertNativeHostContract(native);
        return {
          ops: injected,
          kind: "native",
          target: native.__host ?? "unknown",
          strict: false
        };
      }
      return {
        ops: injected,
        kind: "injected",
        target: injected.__host ?? "injected",
        strict: true
      };
    }
    if (native !== undefined && nativeMarked) {
      assertNativeHostContract(native);
      return {
        ops: native,
        kind: "native",
        target: native.__host ?? "unknown",
        strict: false
      };
    }
    if (native) {
      return {
        ops: native,
        kind: "injected",
        target: "injected",
        strict: true
      };
    }
    throw new Error("PocketJS: no host — pass HostOps to render() (web/test) or run under a native runtime (globalThis.ui)");
  }
  function installHost(host) {
    current = host;
  }
  function getHost() {
    if (!current) {
      throw new Error("PocketJS: host not installed — call render() first");
    }
    return current;
  }
  function getOps() {
    return getHost().ops;
  }
  function peekOps() {
    return current?.ops ?? null;
  }
  function installFrameHandler(fn) {
    globalThis.frame = fn;
  }
  function installResizeViewportHook(resizeViewport) {
    const globals = globalThis;
    const previous = globals.__pocketResizeViewport;
    const hook = (width, height) => resizeViewport(width, height);
    globals.__pocketResizeViewport = hook;
    return () => {
      if (globals.__pocketResizeViewport !== hook)
        return;
      if (previous)
        globals.__pocketResizeViewport = previous;
      else
        delete globals.__pocketResizeViewport;
    };
  }
  function parseHexColor(s) {
    let hex = s.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = [...hex].map((character) => character + character).join("");
    }
    if (hex.length !== 6 && hex.length !== 8) {
      throw new Error(`PocketJS: bad color '${s}' (expected #rgb/#rgba/#rrggbb/#rrggbbaa)`);
    }
    if (!/^[0-9a-fA-F]+$/.test(hex))
      throw new Error(`PocketJS: bad color '${s}'`);
    const n = parseInt(hex, 16);
    if (hex.length === 6) {
      return abgr(n >>> 16 & 255, n >>> 8 & 255, n & 255, 255);
    }
    return abgr(n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255);
  }
  function encodePropValue(prop, value) {
    const kind = PROP_VALUE_KIND[prop];
    if (typeof value === "string") {
      if (kind === VALUE_KIND.color)
        return parseHexColor(value);
      const n = Number(value);
      if (Number.isNaN(n)) {
        throw new Error(`PocketJS: non-numeric value '${value}' for prop '${prop}'`);
      }
      value = n;
    }
    if (kind === VALUE_KIND.color || kind === VALUE_KIND.int)
      return value >>> 0;
    return value;
  }

  // ../../framework/src/clock.ts
  var TICKS_PER_SECOND = validTickHz(60);
  function validTickHz(hz) {
    if (!Number.isInteger(hz) || hz < 1 || hz > 240) {
      throw new Error(`PocketJS: __POCKET_TICK_HZ__ must be an integer from 1 through 240, got ${hz}`);
    }
    return hz;
  }
  var VALID_HZ = divisorsOf(TICKS_PER_SECOND);
  function divisorsOf(n) {
    const out = [];
    for (let d = 1;d <= n; d++) {
      if (n % d === 0)
        out.push(d);
    }
    return out;
  }
  var hz = TICKS_PER_SECOND;
  var frame = -1;
  var timerSeq = 0;
  var timers = [];
  var nextDue = Infinity;
  function normalizeHz(raw) {
    if (!Number.isFinite(raw) || raw <= 0)
      return TICKS_PER_SECOND;
    let best = VALID_HZ[0];
    for (const v of VALID_HZ) {
      if (Math.abs(v - raw) < Math.abs(best - raw))
        best = v;
    }
    return best;
  }
  function simulationHz() {
    return hz;
  }
  function ticksPerFrame() {
    return TICKS_PER_SECOND / hz;
  }
  function virtualFrame() {
    return frame < 0 ? 0 : frame;
  }
  function virtualNow() {
    return virtualFrame() / hz;
  }
  function resetClock() {
    const raw = globalThis.__simHz;
    hz = typeof raw === "number" ? normalizeHz(raw) : TICKS_PER_SECOND;
    frame = -1;
    timers = [];
    nextDue = Infinity;
    timerSeq = 0;
  }
  function __advanceClock() {
    frame = frame < 0 ? 0 : frame + 1;
    if (timers.length === 0 || frame < nextDue)
      return;
    const due = timers.filter((t) => t.at <= frame).sort((a, b) => a.at - b.at || a.seq - b.seq);
    if (due.length > 0)
      timers = timers.filter((t) => t.at > frame);
    nextDue = Infinity;
    for (const t of timers)
      if (t.at < nextDue)
        nextDue = t.at;
    for (const t of due)
      t.cb();
  }

  // ../../framework/src/analog.ts
  var ANALOG_DEADZONE = 0.12;
  var analogPacked = ANALOG_CENTER;
  var rightPacked = ANALOG_CENTER;
  function __setAnalog(packed, right = undefined) {
    analogPacked = packed === undefined ? ANALOG_CENTER : packed & 65535;
    rightPacked = right === undefined ? ANALOG_CENTER : right & 65535;
  }
  function __resetAnalog() {
    analogPacked = rightPacked = ANALOG_CENTER;
  }
  function axis(raw) {
    const value = Math.max(-1, Math.min(1, (raw - 128) / 127));
    const magnitude = Math.abs(value);
    if (magnitude < ANALOG_DEADZONE)
      return 0;
    return Math.sign(value) * (magnitude - ANALOG_DEADZONE) / (1 - ANALOG_DEADZONE);
  }
  function analogX() {
    return axis(analogPacked >> 8 & 255);
  }
  function analogY() {
    return axis(analogPacked & 255);
  }

  // ../../contracts/spec/motion.ts
  var MotionLevel = {
    Gravity: 1,
    Inertial: 2,
    Geomagnetic: 3
  };
  var MOTION_LEVELS = {
    gravity: MotionLevel.Gravity,
    inertial: MotionLevel.Inertial,
    geomagnetic: MotionLevel.Geomagnetic
  };
  var MotionQuality = {
    Unavailable: 0,
    Unreliable: 1,
    Low: 2,
    Medium: 3,
    High: 4
  };
  var MOTION_MIN_QUALITIES = {
    unreliable: MotionQuality.Unreliable,
    low: MotionQuality.Low,
    medium: MotionQuality.Medium,
    high: MotionQuality.High
  };
  var MotionReferenceFrame = {
    Device: 0,
    Local: 1,
    MagneticNorth: 2,
    TrueNorth: 3
  };
  var MOTION_VALUES = {
    gravityDirection: {
      id: 0,
      level: "gravity",
      components: ["x", "y", "z"],
      metadata: ["quality", "timestamp"]
    },
    inclination: {
      id: 1,
      level: "gravity",
      components: ["degrees"],
      metadata: ["quality", "timestamp"]
    },
    linearAcceleration: {
      id: 2,
      level: "inertial",
      components: ["x", "y", "z"],
      metadata: ["quality", "timestamp"]
    },
    rotationRate: {
      id: 3,
      level: "inertial",
      components: ["x", "y", "z"],
      metadata: ["quality", "timestamp"]
    },
    orientation: {
      id: 4,
      level: "inertial",
      components: ["w", "x", "y", "z"],
      metadata: ["quality", "referenceFrame", "epoch", "timestamp"]
    },
    heading: {
      id: 5,
      level: "geomagnetic",
      components: ["degrees", "accuracy"],
      metadata: ["quality", "referenceFrame", "timestamp"]
    },
    screenRotation: {
      id: 6,
      level: "gravity",
      derivedFrom: "gravityDirection",
      components: ["degrees"],
      metadata: ["quality", "timestamp"]
    },
    tilt: {
      id: 7,
      level: "gravity",
      derivedFrom: "gravityDirection",
      components: ["beta", "gamma"],
      metadata: ["quality", "timestamp"]
    },
    angles: {
      id: 8,
      level: "inertial",
      derivedFrom: "orientation",
      components: ["alpha", "beta", "gamma"],
      metadata: ["quality", "referenceFrame", "epoch", "timestamp"]
    }
  };

  // ../../contracts/spec/microts.ts
  var MICROTS_NUMERIC_TYPES = ["i8", "i16", "i32", "i64", "u8", "u16", "u32", "u64", "usize", "f32", "f64"];
  var RelativeAxis = {
    Primary: 0,
    Secondary: 1
  };
  var RelativeAxisUnits = {
    PerDegree: 1000,
    PerTurn: 360000
  };
  var MICROTS_RELATIVE_AXES = {
    primary: RelativeAxis.Primary,
    secondary: RelativeAxis.Secondary
  };
  var pixelProps = new Set(["width", "height", "minW", "minH", "maxW", "maxH", "paddingT", "paddingR", "paddingB", "paddingL", "marginT", "marginR", "marginB", "marginL", "gap", "basis", "insetT", "insetR", "insetB", "insetL", "radius", "borderWidth", "bevelWidth", "lineHeight", "tracking", "translateX", "translateY", "translateZ", "perspective", "arcWidth"]);
  var degreeProps = new Set(["rotate", "rotateX", "rotateY", "arcStart", "arcSweep", "skewX"]);
  var MICROTS_ELEMENTS = {
    View: {
      nodeType: NODE_TYPE.view,
      attributes: ["class", "style", "focusable", "debug-name"],
      events: ["press"]
    },
    Text: {
      nodeType: NODE_TYPE.text,
      attributes: ["class", "style"],
      styleProps: ["textColor", "opacity"],
      events: []
    },
    Image: {
      nodeType: NODE_TYPE.image,
      attributes: ["class", "src"],
      events: []
    }
  };
  var MICROTS_STYLE_PROPS = Object.fromEntries(Object.entries(PROP).map(([name, id]) => {
    const kind = PROP_VALUE_KIND[name];
    const unit = kind === VALUE_KIND.color ? "Color" : pixelProps.has(name) ? "Px" : degreeProps.has(name) ? "Deg" : undefined;
    return [name, {
      id,
      type: kind === VALUE_KIND.f32 ? "f32" : kind === VALUE_KIND.color ? "u32" : "i32",
      ...unit ? {
        unit
      } : {}
    }];
  }));
  var MICROTS_MATH_BUILTINS = ["sqrt", "sin", "cos", "tan", "asin", "acos", "atan", "exp", "log"];
  var MICROTS_MATH2_BUILTINS = ["atan2", "pow", "hypot"];
  var MICROTS_EXTENDED_BUILTINS = {
    ...Object.fromEntries(MICROTS_NUMERIC_TYPES.map((name) => [name, `export declare function ${name}(value: number): N.${name};`])),
    ...Object.fromEntries(MICROTS_MATH_BUILTINS.map((name) => [name, `export declare function ${name}<T extends N.f32 | N.f64>(value: T): T;`])),
    ...Object.fromEntries(MICROTS_MATH2_BUILTINS.map((name) => [name, `export declare function ${name}<T extends N.f32 | N.f64>(value: T, other: NoInfer<T> | MicroTsPlainNumber): T;`])),
    fill: "export declare function fill<T>(count: N.i32, value: T): T[];",
    push: "export declare function push<T>(target: T[], value: T): void;",
    pop: "export declare function pop<T>(target: T[]): T;",
    insert: "export declare function insert<T>(target: T[], index: N.i32, value: T): void;",
    removeAt: "export declare function removeAt<T>(target: T[], index: N.i32): T;",
    clear: "export declare function clear<T>(target: T[]): void;",
    truncate: "export declare function truncate<T>(target: T[], length: N.i32): void;",
    fillRange: "export declare function fillRange<T>(target: T[], start: N.i32, end: N.i32, value: T): void;",
    copyRange: "export declare function copyRange<T>(target: T[], targetStart: N.i32, source: readonly T[], sourceStart: N.i32, count: N.i32, skip?: T): void;",
    fillRect: "export declare function fillRect<T>(target: T[], start: N.i32, stride: N.i32, width: N.i32, height: N.i32, value: T): void;",
    copyRect: "export declare function copyRect<T>(target: T[], targetStart: N.i32, targetStride: N.i32, source: readonly T[], sourceStart: N.i32, sourceStride: N.i32, width: N.i32, height: N.i32, skip?: T): void;",
    codePoints: "export declare function codePoints(value: string): N.i32[];",
    fromCodePoint: "export declare function fromCodePoint(code: N.i32): string;",
    embedBytes: "export declare function embedBytes(path: string): N.u8[];"
  };

  // ../../framework/src/relative-axis.ts
  var pending = [0, 0];
  var current2 = [0, 0];
  var EMPTY_AXIS_DELTAS = Object.freeze([]);
  function validate(axis, delta) {
    if (axis !== RelativeAxis.Primary && axis !== RelativeAxis.Secondary)
      throw new Error(`Unknown relative axis ${axis}`);
    if (!Number.isInteger(delta) || delta < -2147483648 || delta > 2147483647)
      throw new Error("Relative-axis deltas must be signed i32 millidegrees");
  }
  function sum(a, b) {
    return Math.min(2147483647, Math.max(-2147483648, a + b));
  }
  function __takeAxisDeltas(deltas) {
    if (deltas !== undefined) {
      for (const {
        axis,
        delta
      } of deltas)
        validate(axis, delta);
      pending[0] = pending[1] = 0;
      return deltas;
    }
    const result = pending.some((delta) => delta !== 0) ? pending.flatMap((delta, axis) => delta === 0 ? [] : [{
      axis,
      delta
    }]) : EMPTY_AXIS_DELTAS;
    pending[0] = pending[1] = 0;
    return result;
  }
  function __beginAxisFrame(deltas) {
    current2[0] = current2[1] = 0;
    for (const {
      axis,
      delta
    } of __takeAxisDeltas(deltas)) {
      current2[axis] = sum(current2[axis], delta);
    }
  }
  function __endAxisFrame() {
    current2[0] = current2[1] = 0;
  }
  function __resetAxisInput() {
    pending[0] = pending[1] = current2[0] = current2[1] = 0;
  }

  // ../../framework/src/motion.ts
  var pending2 = null;
  var current3 = null;
  var QUALITIES = Object.values(MotionQuality);
  var FRAMES = Object.values(MotionReferenceFrame);
  function fail(member, rule) {
    throw new Error(`Motion state ${member} must be ${rule}`);
  }
  function f32(value, member) {
    const rounded = typeof value === "number" ? Math.fround(value) + 0 : NaN;
    return Number.isFinite(rounded) ? rounded : fail(member, "a finite f32");
  }
  function quality(value, member) {
    return QUALITIES.includes(value) ? value + 0 : fail(`${member}.quality`, `a MotionQuality id (${QUALITIES.join(", ")})`);
  }
  function referenceFrame(value, member) {
    return FRAMES.includes(value) ? value + 0 : fail(`${member}.referenceFrame`, `a MotionReferenceFrame id (${FRAMES.join(", ")})`);
  }
  function epoch(value, member) {
    return Number.isInteger(value) && value >= 0 && value <= 4294967295 ? value + 0 : fail(`${member}.epoch`, "a u32");
  }
  function components(value, member, length) {
    if (!Array.isArray(value) || value.length !== length)
      fail(`${member}.value`, `${length} numbers`);
    return Array.from(value, (component, index) => f32(component, `${member}.value[${index}]`));
  }
  function estimate(state, member) {
    const value = state[member];
    if (value == null)
      return;
    return typeof value === "object" ? value : fail(member, "an estimate object");
  }
  function __copyMotionState(state) {
    if (state === null || typeof state !== "object")
      throw new Error("A motion state must be an object");
    if (!Number.isSafeInteger(state.timestamp) || state.timestamp < 0)
      fail("timestamp", "non-negative integer microseconds");
    const out = {
      timestamp: state.timestamp + 0
    };
    for (const member of ["gravityDirection", "linearAcceleration", "rotationRate"]) {
      const value = estimate(state, member);
      if (value)
        out[member] = {
          value: components(value.value, member, 3),
          quality: quality(value.quality, member)
        };
    }
    for (const member of ["inclination", "screenRotation"]) {
      const value = estimate(state, member);
      if (value)
        out[member] = {
          value: f32(value.value, `${member}.value`),
          quality: quality(value.quality, member)
        };
    }
    const tilt = estimate(state, "tilt");
    if (tilt)
      out.tilt = {
        value: components(tilt.value, "tilt", 2),
        quality: quality(tilt.quality, "tilt")
      };
    const orientation = estimate(state, "orientation");
    if (orientation) {
      out.orientation = {
        value: components(orientation.value, "orientation", 4),
        quality: quality(orientation.quality, "orientation"),
        referenceFrame: referenceFrame(orientation.referenceFrame, "orientation"),
        epoch: epoch(orientation.epoch, "orientation")
      };
    }
    const angles = estimate(state, "angles");
    if (angles) {
      out.angles = {
        value: components(angles.value, "angles", 3),
        quality: quality(angles.quality, "angles"),
        referenceFrame: referenceFrame(angles.referenceFrame, "angles"),
        epoch: epoch(angles.epoch, "angles")
      };
    }
    const heading = estimate(state, "heading");
    if (heading)
      out.heading = {
        value: f32(heading.value, "heading.value"),
        accuracy: f32(heading.accuracy, "heading.accuracy"),
        quality: quality(heading.quality, "heading"),
        referenceFrame: referenceFrame(heading.referenceFrame, "heading")
      };
    return out;
  }
  function __takeMotionState(state) {
    const result = state === undefined ? pending2 : state === null ? null : __copyMotionState(state);
    pending2 = null;
    return result;
  }
  function __beginMotionFrame(state) {
    current3 = __takeMotionState(state);
  }
  function __endMotionFrame() {
    current3 = null;
  }
  function __resetMotionInput() {
    pending2 = current3 = null;
  }

  // ../../framework/src/native-roots.ts
  var nativeRoots = new Set;
  function isConnected(node) {
    for (let current = node;current; current = current.parent)
      if (nativeRoots.has(current))
        return true;
    return false;
  }
  var NATIVE_NODE = Symbol.for("pocketjs.native-node");
  function markNativeNode(prototype) {
    Object.defineProperty(prototype, NATIVE_NODE, {
      value: true
    });
  }

  // ../../framework/src/frame-dispatch.ts
  class FrameRegistry {
    callbacks = new Set;
    placed = new Map;
    snapshot = null;
    add(callback, placement) {
      if (placement)
        this.placed.set(callback, placement);
      else
        this.callbacks.add(callback);
      this.snapshot = null;
      return () => {
        const removed = this.callbacks.delete(callback);
        if (this.placed.delete(callback) || removed)
          this.snapshot = null;
      };
    }
    clear() {
      this.callbacks.clear();
      this.placed.clear();
      this.snapshot = null;
    }
    freeze() {
      return this.snapshot ??= {
        callbacks: [...this.callbacks],
        placed: [...this.placed]
      };
    }
  }
  function collect(node, queued, ordered) {
    const entries = queued.get(node);
    if (entries)
      for (const invoke of entries)
        ordered.push([node, invoke]);
    for (const child of node.children)
      collect(child, queued, ordered);
  }
  function dispatchFrame(frame, buttons, run, beforeHooks, resolveInput) {
    let pending;
    const enqueue = (node, invoke) => {
      pending ??= new Map;
      const entries = pending.get(node);
      if (entries)
        entries.push(invoke);
      else
        pending.set(node, [invoke]);
    };
    beforeHooks?.(enqueue);
    for (let i = 0;i < frame.callbacks.length; i++)
      frame.callbacks[i](buttons);
    for (let i = 0;i < frame.placed.length; i++) {
      const [callback, node] = frame.placed[i];
      enqueue(node, () => callback(buttons));
    }
    resolveInput?.(enqueue);
    if (!pending)
      return;
    const queued = pending;
    const roots = new Set;
    for (const node of queued.keys()) {
      if (!isConnected(node))
        continue;
      let root = node;
      while (root.parent)
        root = root.parent;
      roots.add(root);
    }
    const ordered = [];
    for (const root of roots)
      collect(root, queued, ordered);
    for (const [node, invoke] of ordered)
      run(node, invoke);
  }

  // ../../framework/src/aot-lifecycle.ts
  function createLifecycleScheduler(batch, update = () => {}) {
    const hooks = new Set;
    let sequence = 0;
    let running = false;
    let dirty = false;
    const dead = () => [...hooks].filter((hook) => hook.destroyed).sort((a, b) => b.sequence - a.sequence);
    const destroy = (entries) => {
      for (const hook of entries) {
        hooks.delete(hook);
        hook.unmount?.();
      }
    };
    return {
      register(callback, phase) {
        const hook = {
          sequence: sequence++,
          [phase]: callback,
          destroyed: false,
          mounted: false
        };
        hooks.add(hook);
        dirty = true;
        return () => {
          hook.destroyed = true;
          dirty = true;
        };
      },
      flush() {
        if (running)
          return;
        running = true;
        try {
          update();
          for (let round = 0;; round++) {
            if (!dirty)
              return;
            dirty = false;
            const removed = dead();
            const added = [...hooks].filter((hook) => !hook.destroyed && !hook.mounted).sort((a, b) => a.sequence - b.sequence);
            if (removed.length === 0 && added.length === 0)
              return;
            const ranHooks = removed.some((hook) => hook.unmount) || added.some((hook) => hook.mount);
            if (ranHooks && round >= 8)
              throw new Error("PocketJS: AOT lifecycle exceeded eight hook rounds in one frame");
            batch(() => {
              destroy(removed);
              for (const hook of added) {
                hook.mounted = true;
                hook.mount?.();
              }
            });
            if (!ranHooks)
              return;
            update();
          }
        } catch (error) {
          dirty = true;
          throw error;
        } finally {
          running = false;
        }
      },
      flushUnmounted() {
        batch(() => destroy(dead()));
      },
      reset() {
        hooks.clear();
        sequence = 0;
        running = false;
        dirty = false;
      }
    };
  }

  // ../../framework/src/guest-tasks.ts
  var boundary;
  var clock = () => boundary ?? {
    frame: virtualFrame(),
    now: virtualNow() * 1000
  };
  var taskTime = () => clock().now;
  var live = new Set;
  var failures = new Map;
  class Awaitable {
    then(done, failed) {
      const wait = this;
      return new Task(function* () {
        return yield wait;
      }(), false).start().then(done, failed);
    }
  }
  var awaitable = (wait) => Object.assign(new Awaitable, wait);
  var thenable = (value) => !!value && (typeof value === "object" || typeof value === "function") && typeof value.then === "function";
  function poll(source) {
    if (source instanceof Task)
      return () => source.outcome();
    if (source instanceof Awaitable) {
      const wait = source, {
        frame,
        now
      } = clock();
      switch (wait.kind) {
        case "frames":
          return () => clock().frame >= frame + Math.max(1, wait.count) ? {} : undefined;
        case "after":
          return () => clock().now >= now + wait.ms ? {} : undefined;
        case "until":
          return () => wait.predicate() ? {
            value: wait.value?.()
          } : undefined;
        case "join": {
          const joined = poll(wait.task);
          return () => {
            const outcome = joined();
            return outcome && {
              value: outcome === "cancelled" ? {
                kind: "cancelled"
              } : {
                kind: "done",
                value: outcome.value
              }
            };
          };
        }
        case "all":
        case "any": {
          const members = wait.members.map(poll), outcomes = members.map(() => {
            return;
          });
          return () => {
            members.forEach((member, index) => {
              outcomes[index] ??= member();
            });
            if (wait.kind === "any")
              return outcomes.find((outcome) => outcome);
            if (outcomes.includes("cancelled"))
              return "cancelled";
            return outcomes.every((outcome) => outcome) ? {
              value: outcomes.map((outcome) => outcome.value)
            } : undefined;
          };
        }
        default:
          throw new TypeError(`a guest task cannot await ${wait.kind}`);
      }
    }
    let outcome, failure;
    source.then((value) => {
      outcome = {
        value
      };
    }, (error) => {
      failure = {
        error
      };
    });
    return () => {
      if (failure)
        throw failure.error;
      return outcome;
    };
  }

  class Task {
    status = "live";
    returning = false;
    running = false;
    listeners = [];
    constructor(body, owned) {
      this.body = body;
      this.owned = owned;
    }
    start() {
      live.add(this);
      this.run(() => this.body.next());
      return this;
    }
    run(resume) {
      for (;; ) {
        let step;
        this.running = true;
        try {
          step = resume();
        } catch (error) {
          failures.set(this, error);
          if (this.status === "live")
            this.settle("failed", error);
          return;
        } finally {
          this.running = false;
        }
        if (this.status !== "live") {
          this.body.return(undefined);
          return;
        }
        const value = step.value;
        if (value instanceof Task || value instanceof Awaitable || thenable(value)) {
          this.returning = !!step.done;
          this.wait = poll(value);
          return;
        }
        if (step.done) {
          this.settle("done", value);
          return;
        }
        resume = () => this.body.next(value);
      }
    }
    ready() {
      let outcome;
      try {
        outcome = this.wait?.();
      } catch (error) {
        return () => {
          if (this.status === "live")
            this.run(() => this.body.throw(error));
        };
      }
      if (!outcome)
        return;
      if (outcome === "cancelled")
        return () => this.cancel();
      const {
        value
      } = outcome;
      return () => {
        if (this.status !== "live")
          return;
        if (this.returning)
          this.settle("done", value);
        else
          this.run(() => this.body.next(value));
      };
    }
    outcome() {
      if (this.status === "failed") {
        failures.delete(this);
        throw this.result;
      }
      return this.status === "live" ? undefined : this.status === "cancelled" ? "cancelled" : {
        value: this.result
      };
    }
    settle(status, result) {
      this.status = status;
      this.result = result;
      this.wait = undefined;
      live.delete(this);
      const listeners = this.listeners;
      this.listeners = [];
      for (const listener of listeners)
        listener();
    }
    cancel() {
      if (this.status !== "live")
        return;
      this.settle("cancelled");
      if (!this.running)
        this.body.return(undefined);
    }
    then(done, failed) {
      return new Promise((resolve, reject) => {
        const settle = () => {
          if (this.status === "done")
            resolve(this.result);
          else if (this.status === "failed") {
            failures.delete(this);
            reject(this.result);
          }
        };
        if (this.status === "live")
          this.listeners.push(settle);
        else
          settle();
      }).then(done, failed);
    }
  }
  function resumeGuestTasks(frame, now) {
    boundary = {
      frame,
      now
    };
    if (!live.size && !failures.size)
      return;
    const earlier = [...failures.keys()], ready = [...live].flatMap((task) => task.ready() ?? []);
    for (const run of ready)
      run();
    const unreceived = earlier.filter((task) => failures.has(task)).map((task) => {
      const error = failures.get(task);
      failures.delete(task);
      return error;
    });
    if (unreceived.length)
      throw unreceived[0];
  }
  function resetGuestTaskClock() {
    boundary = undefined;
    failures.clear();
  }
  function cancelRootTasks() {
    for (const task of [...live])
      if (!task.owned)
        task.cancel();
  }
  var cancels = new WeakMap;

  // ../../framework/src/model-reactive.ts
  var copy = (value) => {
    if (Array.isArray(value))
      return value.map(copy);
    if (value && typeof value === "object")
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v)]));
    return value;
  };
  var regions = new Set;
  function reactModelRegions() {
    for (const region of regions) {
      if (region.disposed) {
        regions.delete(region);
        continue;
      }
      if (!region.initial && region.dirty) {
        region.react();
        region.settle();
      }
    }
  }
  // ../../framework/src/model-tasks.ts
  var services = new Map;
  var deliveries = [];
  function deliverModelResult(request, value) {
    deliveries.push({
      request,
      value
    });
  }
  var key = (r) => `${r.task.region}:${r.task.function}:${r.task.call}:${r.wait}:${r.member}`;
  var taskRuntimes = new Set;
  var lastBoundary;
  var pendingRequests = new Map;
  var commands = [];
  var commandHandler;
  function registerModelCommandHandler(handler) {
    const previous = commandHandler;
    commandHandler = handler;
    return () => {
      if (commandHandler === handler)
        commandHandler = previous;
    };
  }
  function queueModelCommand(command) {
    commands.push(command);
  }
  function drainModelCommands() {
    const queue = commands;
    commands = [];
    for (const command of queue)
      command();
  }
  function resetModelTaskClock() {
    lastBoundary = undefined;
    resetGuestTaskClock();
    for (const runtime of taskRuntimes)
      runtime.resetClock();
  }
  function disposeModelTasks(region) {
    for (const runtime of taskRuntimes)
      if (runtime.region === region)
        runtime.dispose();
  }
  function resumeModelTasks(frame = virtualFrame() + 1, now = virtualNow() * 1000) {
    lastBoundary = {
      frame,
      now
    };
    resumeGuestTasks(frame, now);
    if (taskRuntimes.size === 0 && deliveries.length === 0)
      return;
    const incoming = deliveries;
    deliveries = [];
    const values = new Map;
    for (const item of incoming) {
      const pending = pendingRequests.get(key(item.request));
      if (pending && pending.task.status === "live" && !pending.runtime.region.disposed) {
        const source = pending.wait.source;
        const value = source.kind === "service" && !services.get(source.service)?.validate(item.value) ? {
          kind: "malformed"
        } : copy(item.value);
        pending.wait.ready = true;
        pending.wait.result = value;
        pending.wait.delivered = true;
        values.set(key(item.request), value);
        pending.runtime.region.emit("delivery", {
          request: item.request,
          value
        });
      } else
        ([...taskRuntimes].find((runtime) => runtime.region.instance === item.request.task.region) ?? taskRuntimes.values().next().value)?.region.emit("delivery-drop", {
          request: item.request
        });
    }
    const ready = [...taskRuntimes].sort((a, b) => a.region.instance - b.region.instance).flatMap((runtime) => runtime.snapshot(frame, now, values));
    for (const run of ready)
      run();
  }

  // ../../framework/src/lifecycle-solid-aot.ts
  var scheduler = createLifecycleScheduler((run) => batch(() => {
    run();
    reactModelRegions();
  }));
  var roots = new WeakSet;
  var models = new Map;
  function registerModelLifecycle(region, root = false) {
    const mount = scheduler.register(() => {
      if (!region.disposed && region.initial) {
        region.react(true);
        region.settle();
      }
    }, "mount");
    const unmount = scheduler.register(() => {
      region.dispose();
      disposeModelTasks(region);
      models.delete(region);
    }, "unmount");
    const dispose = () => {
      mount();
      unmount();
    };
    models.set(region, {
      root,
      dispose
    });
    return dispose;
  }
  function disposeRootModelRegions() {
    for (const entry of models.values())
      if (entry.root)
        entry.dispose();
    cancelRootTasks();
  }
  function flushLifecycleHooks() {
    scheduler.flush();
    drainModelCommands();
  }
  function flushUnmountedHooks() {
    scheduler.flushUnmounted();
    drainModelCommands();
  }
  function resetLifecycleHooks() {
    scheduler.reset();
    roots = new WeakSet;
    for (const [region, entry] of [...models])
      if (!region.disposed && region.initial)
        registerModelLifecycle(region, entry.root);
  }

  // ../../contracts/spec/animation.ts
  var ANIMATION_CLASSES = ["composited", "repaint", "still"];

  // ../../framework/src/anim.ts
  var animationClass = ANIMATION_CLASSES.includes("composited") ? "composited" : "composited";
  var EASING_BY_NAME = {
    linear: ENUMS.Easing.Linear,
    in: ENUMS.Easing.EaseIn,
    out: ENUMS.Easing.EaseOut,
    "in-out": ENUMS.Easing.EaseInOut,
    "out-back": ENUMS.Easing.OutBack,
    spring: ENUMS.Easing.Spring,
    "spring-bouncy": ENUMS.Easing.SpringBouncy
  };
  function nodeId(node) {
    return typeof node === "number" ? node : node.id;
  }
  function animatablePropId(prop) {
    const propId = PROP[prop];
    if (propId === undefined) {
      throw new Error(`PocketJS: unknown prop '${prop}'`);
    }
    if (animBit(prop) < 0) {
      throw new Error(`PocketJS: prop '${prop}' is not animatable (see spec ANIMATABLE)`);
    }
    return propId;
  }
  var slots;
  function installSlotAnimation(value) {
    slots = value;
  }
  var isSlot = (node) => typeof node === "function" && node.__pocketNodeRef;
  function slotAnimation() {
    if (!slots)
      throw new Error("PocketJS: this framework animates nodes, not node slots");
    return slots;
  }
  function animate(node, prop, to, opts = {}) {
    if (isSlot(node))
      return slotAnimation().animate(node, prop, to, opts);
    const propId = animatablePropId(prop);
    if (animationClass === "still") {
      getOps().setProp(nodeId(node), propId, encodePropValue(prop, to));
      return 0;
    }
    let easing;
    if (typeof opts.easing === "number") {
      easing = opts.easing;
    } else {
      const named = EASING_BY_NAME[opts.easing ?? "out"];
      if (named === undefined) {
        throw new Error(`PocketJS: unknown easing '${opts.easing}'`);
      }
      easing = named;
    }
    return getOps().animate(nodeId(node), propId, encodePropValue(prop, to), opts.dur ?? 200, easing, opts.delay ?? 0);
  }
  function jump(node, prop, value) {
    if (isSlot(node)) {
      slotAnimation().jump(node, prop, value);
      return;
    }
    getOps().setProp(nodeId(node), animatablePropId(prop), encodePropValue(prop, value));
  }

  // ../../framework/src/model-node-ref.ts
  var references = new WeakMap;
  function clearNodeReferences(node) {
    for (const child of node.children)
      clearNodeReferences(child);
    for (const slot of references.get(node) ?? [])
      slot.current = null;
    references.delete(node);
  }

  // ../../framework/src/model-animation.ts
  var pending3 = new Map;
  function installModelAnimationCommands() {
    registerModelCommandHandler((region, op, args, request) => {
      if (op === "log") {
        console.log(...args);
        return;
      }
      if (op !== "animate" && op !== "jump")
        throw new Error(`Unknown model command ${op}`);
      const slot = region.refs.get(String(args[0]));
      const node = slot?.current;
      if (!node) {
        if (request)
          deliverModelResult(request, "dropped");
        return;
      }
      if (op === "jump") {
        jump(node, args[1], args[2]);
        return;
      }
      if (request && !getOps().takeAnimationCompletions)
        throw new Error("Host lacks model animation completions; rebuild the host with Model AOT support");
      const id = animate(node, args[1], args[2], args[3]);
      if (request) {
        if (id < 0)
          deliverModelResult(request, "dropped");
        else
          pending3.set(id, (result) => deliverModelResult(request, result));
        return () => {
          pending3.delete(id);
        };
      }
    });
  }
  installModelAnimationCommands();
  installSlotAnimation({
    animate(slot, prop, to, opts) {
      let result, end = Infinity;
      queueModelCommand(() => {
        const id = slot.current ? animate(slot.current, prop, to, opts) : -1;
        if (id < 0)
          result = "dropped";
        else if (animationClass === "still")
          result = "ended";
        else if (getOps().takeAnimationCompletions)
          pending3.set(id, (value) => {
            result = value;
          });
        else
          end = taskTime() + (opts?.delay ?? 0) + (opts?.dur ?? 200);
      });
      return awaitable({
        kind: "until",
        predicate: () => result !== undefined || taskTime() >= end,
        value: () => result ?? "ended"
      });
    },
    jump(slot, prop, value) {
      queueModelCommand(() => {
        if (slot.current)
          jump(slot.current, prop, value);
      });
    }
  });
  function pollModelAnimations() {
    if (!pending3.size)
      return;
    const raw = getOps().takeAnimationCompletions?.();
    if (!raw)
      return;
    const completions = JSON.parse(raw);
    for (const [id, reason] of completions) {
      const finish = pending3.get(id);
      if (!finish)
        continue;
      pending3.delete(id);
      finish(reason === 0 ? "ended" : reason === 1 ? "replaced" : "dropped");
    }
  }

  // ../../framework/src/frame.ts
  var registry = new FrameRegistry;
  var systemRegistry = new FrameRegistry;
  var appSuspended = false;
  var merged = null;
  var NO_FRAME = {
    callbacks: [],
    placed: []
  };
  var buttonHandlerBlockDepth = 0;
  var SystemFrameContext = createContext(false);
  function frameSnapshot() {
    const app = appSuspended ? NO_FRAME : registry.freeze();
    const system = systemRegistry.freeze();
    if (system.callbacks.length === 0 && system.placed.length === 0)
      return app;
    if (merged?.app !== app || merged.system !== system) {
      merged = {
        app,
        system,
        frame: {
          callbacks: [...app.callbacks, ...system.callbacks],
          placed: [...app.placed, ...system.placed]
        }
      };
    }
    return merged.frame;
  }
  var runInRow = (node, invoke) => withRowSnapshot(nodeRow(node), invoke);
  function resetFrameHooks() {
    resetModelTaskClock();
    registry.clear();
    systemRegistry.clear();
    appSuspended = false;
    merged = null;
    buttonHandlerBlockDepth = 0;
    __resetAnalog();
    __resetAxisInput();
    __resetMotionInput();
    resetLifecycleHooks();
  }
  function runFrameHooks(buttons, axisDeltas, resolveInput, beforeHooks, motion) {
    __beginAxisFrame(axisDeltas);
    try {
      __beginMotionFrame(motion);
      const frame = frameSnapshot();
      batch(() => {
        pollModelAnimations();
        resumeModelTasks();
        dispatchFrame(frame, buttons, runInRow, beforeHooks, resolveInput);
        reactModelRegions();
      });
      flushLifecycleHooks();
    } finally {
      __endAxisFrame();
      __endMotionFrame();
    }
  }
  function registerFrame(callback, placement) {
    const row = useContext(RowContext);
    const target = useContext(SystemFrameContext) ? systemRegistry : registry;
    const wrapped = placement ? callback : row ? (buttons) => withRowSnapshot(row, () => callback(buttons)) : (buttons) => callback(buttons);
    const dispose = target.add(wrapped, placement);
    onCleanup(dispose);
    return dispose;
  }
  function onFrame(callback) {
    registerFrame(callback);
  }

  // ../../framework/src/bytes.ts
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var B64_INV = {};
  for (let i = 0;i < B64.length; i++)
    B64_INV[B64[i]] = i;

  // ../../framework/src/pak.ts
  var map = null;
  var bytes = null;
  function readKey(u8, off, len) {
    let s = "";
    for (let i = 0;i < len; i++)
      s += String.fromCharCode(u8[off + i]);
    return s;
  }
  function parse(ab) {
    const dv = new DataView(ab);
    if (ab.byteLength < PAK_HEADER_SIZE || dv.getUint32(0, true) !== PAK_MAGIC) {
      throw new Error("pak: bad magic");
    }
    const version = dv.getUint16(4, true);
    if (version !== PAK_VERSION) {
      throw new Error("pak: unsupported version " + version);
    }
    const entryCount = dv.getUint32(8, true);
    const dirOff = dv.getUint32(12, true);
    const namesOff = dv.getUint32(16, true);
    const u8 = new Uint8Array(ab);
    const m = new Map;
    for (let i = 0;i < entryCount; i++) {
      const e = dirOff + i * PAK_ENTRY_SIZE;
      const blobOff = dv.getUint32(e + 4, true);
      const byteLen = dv.getUint32(e + 8, true);
      const nameOff = dv.getUint32(e + 12, true);
      const nameLen = dv.getUint16(e + 16, true);
      const dtype = u8[e + 18];
      m.set(readKey(u8, namesOff + nameOff, nameLen), {
        off: blobOff,
        len: byteLen,
        dtype
      });
    }
    map = m;
    bytes = u8;
  }
  function loadPack(ab) {
    parse(ab);
  }
  function ensureLoaded() {
    if (map)
      return;
    const ab = globalThis.__pak;
    if (!ab)
      return;
    parse(ab);
  }
  function hasPack() {
    ensureLoaded();
    return map !== null;
  }
  function entries(prefix = "") {
    ensureLoaded();
    if (!map)
      return [];
    const out = [];
    for (const key of map.keys()) {
      if (key.length >= prefix.length && key.slice(0, prefix.length) === prefix) {
        out.push(key);
      }
    }
    out.sort();
    return out;
  }
  function get(key, start = 0, end) {
    ensureLoaded();
    const e = map ? map.get(key) : undefined;
    if (!e) {
      throw new Error("pak: missing key " + key + " (no __pak provided, or the pack is incomplete)");
    }
    const stop = end ?? e.len;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(stop) || start < 0 || stop < start || stop > e.len)
      throw new RangeError("pak: invalid byte range");
    return bytes.slice(e.off + start, e.off + stop);
  }

  // ../../framework/src/input.ts
  var root = null;
  var focused = null;
  var pressedNode = null;
  var prevButtons = 0;
  var deferredPressCapture;
  var focusScopeStack = [];
  var focusGridStack = [];
  var focusControllerStack = [];
  function setInputRoot(r) {
    root = r;
    focused = null;
    pressedNode = null;
    prevButtons = 0;
    focusScopeStack.length = 0;
    focusGridStack.length = 0;
    focusControllerStack.length = 0;
    if (cursor) {
      cursor.pressTarget = null;
      cursor.target = null;
      cursor.spriteDirty = true;
      cursor.fresh = true;
      cursor.vw = 0;
      if (cursor.tex >= 0) {
        const ops = getOps();
        ops.setCursor?.(-1, 0, 0, 0, 0);
        ops.freeTexture?.(cursor.tex);
        cursor.tex = -1;
      }
    }
  }
  function registerPress(node, fn) {
    node.onPress = fn ?? undefined;
  }
  function registerFocusable(node, on) {
    node.focusable = on;
    __notifyTreeMutation();
    if (!on && focused === node) {
      focusNode(null);
    }
  }
  function focusNode(node) {
    if (pressedNode && pressedNode !== node)
      setPressedNode(null);
    focused = node;
    getOps().setFocus(node ? node.id : 0);
  }
  function setPressedNode(node) {
    if (pressedNode === node)
      return;
    const ops = getOps();
    if (pressedNode)
      ops.setActive?.(pressedNode.id, 0);
    pressedNode = node;
    if (node)
      ops.setActive?.(node.id, 1);
  }
  function activeFocusRoot() {
    return focusScopeStack.length > 0 ? focusScopeStack[focusScopeStack.length - 1] : root;
  }
  function collectFocusables(node, out) {
    if (!node)
      return;
    if (node.focusable)
      out.push(node);
    if (!Array.isArray(node.children))
      return;
    for (let i = 0;i < node.children.length; i++) {
      collectFocusables(node.children[i], out);
    }
  }
  function focusables() {
    const out = [];
    const r = activeFocusRoot();
    if (r)
      collectFocusables(r, out);
    return out;
  }
  function linearDirection(direction) {
    return direction === "down" || direction === "right" ? 1 : -1;
  }
  function moveLinearFocus(direction) {
    const dir = linearDirection(direction);
    const list = focusables();
    if (list.length === 0) {
      if (focused)
        focusNode(null);
      return;
    }
    const i = focused ? list.indexOf(focused) : -1;
    if (i < 0) {
      focusNode(dir === 1 ? list[0] : list[list.length - 1]);
      return;
    }
    const j = i + dir;
    if (j < 0 || j >= list.length)
      return;
    focusNode(list[j]);
  }
  function activeGrid() {
    if (!focused)
      return null;
    const active = activeFocusRoot();
    if (active && !isWithin(focused, active))
      return null;
    for (let i = focusGridStack.length - 1;i >= 0; i--) {
      const grid = focusGridStack[i];
      if (active && !isWithin(grid.node, active) && !isWithin(active, grid.node))
        continue;
      if (isWithin(focused, grid.node))
        return grid;
    }
    return null;
  }
  function moveGridFocus(direction) {
    const grid = activeGrid();
    if (!grid)
      return false;
    const list = [];
    collectFocusables(grid.node, list);
    if (list.length === 0) {
      if (focused)
        focusNode(null);
      return true;
    }
    const columns = grid.columns;
    const i = focused ? list.indexOf(focused) : -1;
    if (i < 0) {
      focusNode(linearDirection(direction) === 1 ? list[0] : list[list.length - 1]);
      return true;
    }
    let j = i;
    switch (direction) {
      case "right":
        if (i + 1 < list.length && i % columns < columns - 1)
          j = i + 1;
        else if (grid.wrap)
          j = Math.floor(i / columns) * columns;
        break;
      case "left":
        if (i % columns > 0)
          j = i - 1;
        else if (grid.wrap)
          j = Math.min(list.length - 1, Math.floor(i / columns) * columns + columns - 1);
        break;
      case "down":
        if (i + columns < list.length)
          j = i + columns;
        else if (grid.wrap)
          j = i % columns;
        break;
      case "up":
        if (i - columns >= 0)
          j = i - columns;
        else if (grid.wrap) {
          const col = i % columns;
          j = col;
          while (j + columns < list.length)
            j += columns;
        }
        break;
    }
    if (j !== i)
      focusNode(list[j]);
    return true;
  }
  function activeController() {
    if (!focused)
      return null;
    const active = activeFocusRoot();
    if (active && !isWithin(focused, active))
      return null;
    for (let i = focusControllerStack.length - 1;i >= 0; i--) {
      const ctl = focusControllerStack[i];
      if (active && !isWithin(ctl.node, active) && !isWithin(active, ctl.node))
        continue;
      if (isWithin(focused, ctl.node))
        return ctl;
    }
    return null;
  }
  function moveFocus(direction) {
    const ctl = activeController();
    if (ctl && ctl.move(direction))
      return;
    if (moveGridFocus(direction))
      return;
    moveLinearFocus(direction);
  }
  function withDeferredPress(defer, run) {
    const previous = deferredPressCapture;
    deferredPressCapture = defer;
    try {
      run();
    } finally {
      deferredPressCapture = previous;
    }
  }
  function firePress(defer) {
    firePressFrom(focused, defer);
  }
  function firePressFrom(start, defer = deferredPressCapture) {
    let n = start;
    while (n) {
      if (n.onPress) {
        if (defer) {
          const node = n, callback = n.onPress;
          defer(node, () => callback.call(node));
        } else
          n.onPress();
        return;
      }
      n = n.parent;
    }
  }
  function setActiveNode(node) {
    setPressedNode(node);
  }
  function pressNode(node) {
    focusNode(node);
    firePressFrom(node);
  }
  function isWithin(node, ancestor) {
    if (!node || !ancestor)
      return false;
    let n = node;
    while (n) {
      if (n === ancestor)
        return true;
      n = n.parent;
    }
    return false;
  }
  function firstFocusable(node) {
    if (!node)
      return null;
    if (node.focusable)
      return node;
    if (!Array.isArray(node.children))
      return null;
    for (let i = 0;i < node.children.length; i++) {
      const f = firstFocusable(node.children[i]);
      if (f)
        return f;
    }
    return null;
  }
  function notifyDetached(node) {
    if (!focused || !isWithin(focused, node))
      return;
    const parent = node.parent;
    if (parent) {
      const idx = parent.children.indexOf(node);
      for (let i = idx + 1;i < parent.children.length; i++) {
        const f = firstFocusable(parent.children[i]);
        if (f) {
          focusNode(f);
          return;
        }
      }
      for (let i = idx - 1;i >= 0; i--) {
        const f = firstFocusable(parent.children[i]);
        if (f) {
          focusNode(f);
          return;
        }
      }
      let a = parent;
      while (a) {
        if (a.focusable) {
          focusNode(a);
          return;
        }
        a = a.parent;
      }
    }
    focusNode(null);
  }
  var cursor = null;
  var inputGen = 0;
  function __notifyTreeMutation() {
    inputGen++;
  }
  var ARROW_OUTLINE = [1, 3, 5, 9, 17, 33, 65, 129, 257, 513, 1985, 73, 149, 147, 288, 480];
  var ARROW_FILL = [0, 0, 2, 6, 14, 30, 62, 126, 254, 510, 62, 54, 98, 96, 192, 0];
  function defaultArrowRGBA() {
    const px = new Uint8Array(16 * 16 * 4);
    for (let y = 0;y < 16; y++) {
      for (let x = 0;x < 16; x++) {
        const outline = ARROW_OUTLINE[y] >> x & 1;
        const fill = ARROW_FILL[y] >> x & 1;
        if (!outline && !fill)
          continue;
        const i = (y * 16 + x) * 4;
        const v = fill ? 255 : 0;
        px[i] = v;
        px[i + 1] = v;
        px[i + 2] = v;
        px[i + 3] = 255;
      }
    }
    return px;
  }
  function cursorInitSprite(c, ops) {
    const sprite = c.sprite;
    c.spriteDirty = false;
    const old = c.tex;
    let tex = -1;
    let blob = null;
    if (typeof sprite.image === "string") {
      try {
        blob = get(sprite.image);
      } catch (err) {
        if (getHost().strict)
          throw err;
        blob = null;
      }
    } else if (sprite.image) {
      blob = sprite.image;
    }
    if (blob) {
      tex = ops.uploadImgEntry ? ops.uploadImgEntry(blob) : uploadImgFallback(ops, blob);
      if (tex < 0 && getHost().strict) {
        throw new Error("enableCursor: cursor image rejected (malformed or RLE-only IMG entry)");
      }
    }
    if (tex < 0) {
      tex = ops.uploadTexture(defaultArrowRGBA(), 16, 16, PSM.PSM_8888);
    }
    c.tex = tex;
    ops.setCursor(tex, sprite.hotspot[0], sprite.hotspot[1], sprite.size[0], sprite.size[1]);
    if (old >= 0 && old !== tex)
      ops.freeTexture?.(old);
  }
  function uploadImgFallback(ops, blob) {
    if (blob.length < 8)
      return -1;
    const dv = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
    if (blob[5] & IMG_FLAG_RLE)
      return -1;
    return ops.uploadTexture(blob.subarray(8), dv.getUint16(0, true), dv.getUint16(2, true), blob[4]);
  }
  function findMirror(node, id) {
    if (!node || id === 0)
      return null;
    if (node.id === id)
      return node;
    const kids = node.children;
    if (!Array.isArray(kids))
      return null;
    for (let i = 0;i < kids.length; i++) {
      const found = findMirror(kids[i], id);
      if (found)
        return found;
    }
    return null;
  }
  var hitRoot = null;
  var auxiliaryHitRoot = null;
  function setHitRoot(r) {
    hitRoot = r;
  }
  function setAuxiliaryHitRoot(r) {
    auxiliaryHitRoot = r;
  }
  function cursorTarget(hit) {
    const scope = focusScopeStack.length > 0 ? focusScopeStack[focusScopeStack.length - 1] : null;
    let n = hit;
    while (n) {
      if (n.focusable && (!scope || isWithin(n, scope)))
        return n;
      n = n.parent;
    }
    return null;
  }
  function touchFocusable(x, y, fact, surface = "primary") {
    return cursorTarget(resolveTouchHit(x, y, fact, surface));
  }
  function resolveTouchHit(x, y, fact, surface = "primary") {
    const searchRoot = surface === "auxiliary" ? auxiliaryHitRoot : hitRoot ?? root;
    if (!searchRoot)
      return null;
    if (fact !== undefined) {
      return fact === 0 ? null : findMirror(searchRoot, fact);
    }
    const ops = getOps();
    const query = surface === "auxiliary" ? ops.hitTestBoundsAuxiliary ?? ops.hitTestAuxiliary : ops.hitTestBounds ?? ops.hitTest;
    if (!query)
      return null;
    return findMirror(searchRoot, query(x, y));
  }
  function cursorFrame(buttons, pressed, released, defer) {
    const c = cursor;
    const ops = getOps();
    if (!ops.hitTest || !ops.setCursor || !ops.setCursorPos)
      return false;
    if (c.vw === 0) {
      const vp = hostViewport(ops);
      c.vw = vp ? vp.w : SCREEN_W;
      c.vh = vp ? vp.h : SCREEN_H;
      if (c.x < 0) {
        c.x = Math.floor(c.vw / 2);
        c.y = Math.floor(c.vh / 2);
      }
    }
    if (c.spriteDirty)
      cursorInitSprite(c, ops);
    let vx = analogX() * c.speed;
    let vy = analogY() * c.speed;
    if (c.dpadSpeed > 0 && vx === 0 && vy === 0) {
      if (buttons & BTN.LEFT)
        vx = -c.dpadSpeed;
      if (buttons & BTN.RIGHT)
        vx = c.dpadSpeed;
      if (buttons & BTN.UP)
        vy = -c.dpadSpeed;
      if (buttons & BTN.DOWN)
        vy = c.dpadSpeed;
    }
    let moved = c.fresh;
    if (vx !== 0 || vy !== 0) {
      const dt = ticksPerFrame() / TICKS_PER_SECOND;
      const nx = Math.min(Math.max(c.x + vx * dt, 0), c.vw - 1);
      const ny = Math.min(Math.max(c.y + vy * dt, 0), c.vh - 1);
      if (nx !== c.x || ny !== c.y) {
        c.x = nx;
        c.y = ny;
        moved = true;
      }
    }
    if (moved)
      ops.setCursorPos(c.x, c.y);
    const edges = (pressed | released) & c.button;
    const gen = inputGen;
    if (moved || edges !== 0 || gen !== c.gen) {
      c.gen = gen;
      c.fresh = false;
      c.target = cursorTarget(findMirror(hitRoot ?? root, ops.hitTest(c.x, c.y)));
    }
    const target = c.target;
    if (target !== focused)
      focusNode(target);
    if (pressed & c.button && target) {
      c.pressTarget = target;
    }
    if (c.pressTarget) {
      setPressedNode(target === c.pressTarget ? c.pressTarget : null);
      if (released & c.button) {
        const fire = target === c.pressTarget;
        c.pressTarget = null;
        setPressedNode(null);
        if (fire)
          firePress(defer);
      }
    } else if (released & c.button) {
      setPressedNode(null);
    }
    return true;
  }
  function handleFrame(buttons, defer) {
    const pressed = buttons & ~prevButtons;
    const released = prevButtons & ~buttons;
    prevButtons = buttons;
    if (cursor && cursorFrame(buttons, pressed, released, defer))
      return;
    if (released & BTN.CIRCLE)
      setPressedNode(null);
    if (pressed === 0)
      return;
    if (pressed & BTN.DOWN)
      moveFocus("down");
    if (pressed & BTN.RIGHT)
      moveFocus("right");
    if (pressed & BTN.UP)
      moveFocus("up");
    if (pressed & BTN.LEFT)
      moveFocus("left");
    if (pressed & BTN.CIRCLE) {
      setPressedNode(focused);
      firePress(defer);
    }
  }

  // ../../framework/src/native-tree.ts
  var treeMutationHook = null;
  function setTreeMutationHook(fn) {
    treeMutationHook = fn;
  }
  function treeMutated() {
    __notifyTreeMutation();
    if (treeMutationHook)
      treeMutationHook();
  }
  function setDebugName(node, name) {
    node.debugName = name || undefined;
    treeMutated();
  }

  class NativeNode {
    constructor(id, type, text) {
      this.id = id;
      this.type = type;
      this.parent = null;
      this.children = [];
      if (text !== undefined)
        this.text = text;
    }
  }
  markNativeNode(NativeNode.prototype);
  var extension;
  var rootMirror = new NativeNode(ROOT_ID, NODE_TYPE.view);
  nativeRoots.add(rootMirror);
  var styleResolver = null;
  function setStyleResolver(fn) {
    styleResolver = fn;
  }
  var missCounters = {
    unknownClass: 0,
    unknownTexture: 0
  };
  var textures = new Map;
  function registerTexture(key, handle) {
    textures.set(key, handle);
  }
  function resolveTexture(key) {
    const handle = textures.get(key);
    if (handle === undefined) {
      if (getHost().strict) {
        throw new Error(`PocketJS: unknown image src "${key}" - no texture registered under that key`);
      }
      missCounters.unknownTexture++;
    }
    return handle;
  }
  var sprites = new Map;
  function registerSprite(key, meta) {
    sprites.set(key, meta);
  }
  var sweepSet = new Set;
  var retained = new Set;
  function subtreeHasRetained(node) {
    if (!node)
      return false;
    if (retained.has(node))
      return true;
    if (node.children) {
      for (let i = 0;i < node.children.length; i++) {
        if (subtreeHasRetained(node.children[i]))
          return true;
      }
    }
    return false;
  }
  function runSweep() {
    if (sweepSet.size === 0)
      return;
    const ops = getOps();
    const keep = [];
    for (const node of sweepSet) {
      if (!node)
        continue;
      if (node.parent !== null)
        continue;
      if (nativeRoots.has(node))
        continue;
      if (subtreeHasRetained(node)) {
        keep.push(node);
        continue;
      }
      clearNodeReferences(node);
      ops.destroyNode(node.id);
    }
    sweepSet.clear();
    for (let i = 0;i < keep.length; i++)
      sweepSet.add(keep[i]);
  }
  function adoptNativeRoot(id, tag = "native-root") {
    if (!Number.isInteger(id) || id <= ROOT_ID) {
      throw new Error(`PocketJS: invalid adopted native root id ${id}`);
    }
    const root = new NativeNode(id, NODE_TYPE.view);
    extension?.created(root, tag);
    nativeRoots.add(root);
    return root;
  }
  function releaseNativeRoot(root) {
    if (root === rootMirror)
      return;
    if (root.children.length > 0) {
      throw new Error("PocketJS: cannot release a native root with mounted children");
    }
    nativeRoots.delete(root);
    sweepSet.delete(root);
    retained.delete(root);
  }
  function createElement(tag) {
    const type = NODE_TYPE[tag];
    if (type === undefined) {
      throw new Error(`PocketJS: unknown element <${tag}> - only view/text/image exist`);
    }
    const node = new NativeNode(getOps().createNode(type), type);
    extension?.created(node, tag);
    return node;
  }
  function createTextNode(value) {
    value = String(value);
    const ops = getOps();
    const id = ops.createNode(NODE_TYPE.text);
    ops.setText(id, value);
    const node = new NativeNode(id, NODE_TYPE.text, value);
    extension?.created(node, "#text");
    return node;
  }
  function replaceText(node, value) {
    value = String(value);
    getOps().replaceText(node.id, value);
    node.text = value;
    treeMutated();
  }
  function isTextNode(node) {
    return node.type === NODE_TYPE.text;
  }
  function unlink(node) {
    const p = node.parent;
    if (!p)
      return;
    const i = p.children.indexOf(node);
    if (i >= 0)
      p.children.splice(i, 1);
    node.parent = null;
  }
  function insertNode(parent, node, anchor) {
    const ops = getOps();
    if (anchor && (anchor.parent !== parent || !parent.children.includes(anchor))) {
      throw new Error("PocketJS: insert anchor is not a child of parent");
    }
    if (anchor === node) {
      sweepSet.delete(node);
      return;
    }
    unlink(node);
    sweepSet.delete(node);
    ops.insertBefore(parent.id, node.id, anchor ? anchor.id : 0);
    if (anchor) {
      const i = parent.children.indexOf(anchor);
      parent.children.splice(i, 0, node);
    } else {
      parent.children.push(node);
    }
    node.parent = parent;
    treeMutated();
  }
  function removeNode(parent, node) {
    if (!node)
      return;
    notifyDetached(node);
    getOps().removeChild(parent.id, node.id);
    unlink(node);
    sweepSet.add(node);
    treeMutated();
  }
  function detachNode(parent, node) {
    removeNode(parent, node);
  }
  function getParentNode(node) {
    return node.parent ?? undefined;
  }
  function getFirstChild(node) {
    return node.children[0];
  }
  function getNextSibling(node) {
    const p = node.parent;
    if (!p)
      return;
    const i = p.children.indexOf(node);
    return i >= 0 ? p.children[i + 1] : undefined;
  }
  function setClass(node, value) {
    const ops = getOps();
    treeMutated();
    if (value == null || value === "") {
      ops.setStyle(node.id, STYLE_ID_NONE);
      return;
    }
    if (typeof value !== "string") {
      throw new Error("PocketJS: class must be a string literal of utilities");
    }
    const styleId = styleResolver ? styleResolver(value) : undefined;
    if (styleId === undefined) {
      if (getHost().strict) {
        throw new Error(`PocketJS: unknown class "${value}" - not in the compiled style table ` + "(dynamic classes must be ternaries of full literals)");
      }
      missCounters.unknownClass++;
      return;
    }
    ops.setStyle(node.id, styleId);
  }
  function setSrc(node, value) {
    const ops = getOps();
    if (value == null || value === "") {
      ops.setImage(node.id, -1);
      return;
    }
    if (typeof value !== "string") {
      throw new Error("PocketJS: src must be a string key");
    }
    const handle = resolveTexture(value);
    if (handle !== undefined)
      ops.setImage(node.id, handle);
  }
  function spriteStep(node, fallback, value = node.frameStep) {
    if (value == null)
      return fallback;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new Error("PocketJS: frameStep must be a finite number");
    }
    return Math.min(65535, Math.max(1, Math.floor(value)));
  }
  function setSpriteSrc(node, value) {
    const ops = getOps();
    if (value == null || value === "") {
      ops.setSprite(node.id, -1, 0, 0, 0);
      return;
    }
    if (typeof value !== "string") {
      throw new Error("PocketJS: sprite must be a string key");
    }
    const meta = sprites.get(value);
    if (meta === undefined) {
      if (getHost().strict) {
        throw new Error(`PocketJS: unknown sprite "${value}" - no sprite atlas registered under that key`);
      }
      missCounters.unknownTexture++;
      return;
    }
    ops.setSprite(node.id, meta.handle, meta.frames, meta.cols, spriteStep(node, meta.step));
  }
  function setStyleObject(node, value, prev) {
    const ops = getOps();
    const next = value ?? {};
    const before = prev ?? {};
    let changed = false;
    for (const key in next) {
      const v = next[key];
      if (before[key] === v)
        continue;
      const propId = PROP[key];
      if (propId === undefined) {
        throw new Error(`PocketJS: unknown style prop '${key}' (see spec PROP)`);
      }
      ops.setProp(node.id, propId, encodePropValue(key, v));
      changed = true;
    }
    if (changed)
      treeMutated();
  }
  function setProp(node, name, value, prev) {
    if (value === prev && name !== "style")
      return value;
    if (name === "className")
      name = "class";
    extension?.prop(node, name, value);
    switch (name) {
      case "class":
        node.class = typeof value === "string" ? value : undefined;
        setClass(node, value);
        return value;
      case "onPress":
      case "on:press":
        registerPress(node, value);
        return value;
      case "src":
        setSrc(node, value);
        return value;
      case "sprite":
        node.sprite = value;
        setSpriteSrc(node, value);
        return value;
      case "frameStep":
        if (value != null)
          spriteStep(node, 1, value);
        node.frameStep = value;
        if (node.sprite != null) {
          const key = node.sprite;
          const meta = sprites.get(String(key));
          if (meta !== undefined) {
            getOps().setSprite(node.id, meta.handle, meta.frames, meta.cols, spriteStep(node, meta.step, value));
          } else {
            setSpriteSrc(node, key);
          }
        }
        return value;
      case "style":
        setStyleObject(node, value, prev);
        return value;
      case "focusable":
        registerFocusable(node, !!value);
        return value;
      case "debugName":
        setDebugName(node, value == null ? undefined : String(value));
        return value;
      case "ref":
      case "nodeRef":
      case "key":
      case "children":
        return value;
      default:
        break;
    }
    if (name === "classList") {
      throw new Error("PocketJS: classList is not supported - use ternaries of full class literals");
    }
    if (name.startsWith("on:") || name.startsWith("bool:") || name.startsWith("prop:")) {
      throw new Error(`PocketJS: unsupported namespaced attribute '${name}'`);
    }
    throw new Error(`PocketJS: unknown property '${name}' on <${tagName(node)}>`);
  }
  function tagName(node) {
    for (const key of Object.keys(NODE_TYPE)) {
      if (NODE_TYPE[key] === node.type)
        return key;
    }
    return String(node.type);
  }

  // ../../framework/src/renderer-solid.ts
  function setProperty(node, name, value, prev) {
    if (name === "ref" && typeof value === "function") {
      value(node);
      return;
    }
    setProp(node, name, value, prev);
  }
  var renderer = createRenderer({
    createElement(type) {
      const node = createElement(type);
      captureNodeRow(node);
      return node;
    },
    createTextNode,
    replaceText,
    isTextNode,
    setProperty,
    insertNode(parent, node, anchor) {
      insertNode(parent, node, anchor);
    },
    removeNode(parent, node) {
      removeNode(parent, node);
    },
    getParentNode,
    getFirstChild,
    getNextSibling
  });
  var {
    render,
    effect,
    memo: memo2,
    createComponent: createComponent2,
    createElement: createElement2,
    insert,
    spread,
    mergeProps: mergeProps2,
    use
  } = renderer;

  // ../../framework/src/pocketui/core/env.ts
  var WIDTH_BREAKS = {
    regular: 420,
    expanded: 560,
    wide: 840
  };
  var HEIGHT_BREAK = 288;
  function widthClass(width) {
    if (width >= WIDTH_BREAKS.wide)
      return "wide";
    if (width >= WIDTH_BREAKS.expanded)
      return "expanded";
    if (width >= WIDTH_BREAKS.regular)
      return "regular";
    return "compact";
  }
  function deriveEnvironment(facts) {
    const motion = facts.motion ?? "composited";
    const tier = facts.tier ?? (motion === "still" ? "micro" : facts.width * facts.height <= 480 * 272 ? "retro" : "full");
    return {
      surface: {
        width: facts.width,
        height: facts.height
      },
      size: {
        width: widthClass(facts.width),
        height: facts.height >= HEIGHT_BREAK ? "regular" : "compact"
      },
      input: {
        touch: facts.touch,
        pointer: facts.pointer,
        buttons: facts.buttons,
        analog: facts.analog,
        keyboard: facts.keyboard
      },
      text: facts.keyboard ? "keyboard" : facts.hostKeyboard ? "host" : "osk",
      glyphs: facts.glyphs ?? "baked",
      motion,
      tier
    };
  }
  function resolveIdioms(env) {
    const {
      input,
      size
    } = env;
    const direct = input.touch || input.pointer;
    return {
      panes: size.width === "wide" ? "triple" : size.width === "expanded" ? "split" : "stack",
      focus: input.buttons,
      commands: {
        legend: input.buttons && !(direct && size.height === "compact" && size.width === "compact"),
        bar: direct,
        shortcuts: input.keyboard,
        menu: input.pointer && size.width !== "compact" ? "popover" : "sheet"
      },
      compose: env.text === "osk" ? "dock" : "inline",
      transfer: direct ? "drag" : "carry",
      transition: env.motion !== "composited" ? "cut" : direct ? "follow" : "animate",
      density: size.width === "compact" || size.height === "compact" ? "compact" : "regular",
      overscan: env.tier === "full" ? 1 : 0.5,
      content: env.tier === "micro" ? "plain" : "full"
    };
  }
  // ../../framework/src/overlay.ts
  var overlayRoot = null;
  function setOverlayRoot(root) {
    overlayRoot = root;
  }

  // ../../framework/src/display.ts
  var roots2 = null;
  function layerStyle(width, height, overlay) {
    return overlay ? {
      width,
      height,
      posType: ENUMS.PosType.Absolute,
      insetT: 0,
      insetR: 0,
      insetB: 0,
      insetL: 0,
      zIndex: 1000,
      hitPass: 1
    } : {
      width,
      height,
      overflow: ENUMS.Overflow.Hidden
    };
  }
  function layer(width, height, overlay) {
    const node = createElement("view");
    setProp(node, "style", layerStyle(width, height, overlay), undefined);
    return node;
  }
  function mountAuxiliarySurface(ops) {
    const descriptor = ops.__auxiliarySurface;
    if (!descriptor) {
      roots2 = null;
      return null;
    }
    if (!Number.isInteger(descriptor.root) || descriptor.root <= 1 || !Number.isFinite(descriptor.w) || descriptor.w <= 0 || !Number.isFinite(descriptor.h) || descriptor.h <= 0) {
      throw new Error("PocketJS: invalid ui.__auxiliarySurface descriptor");
    }
    const native = adoptNativeRoot(descriptor.root, "auxiliary-root");
    const app = layer(descriptor.w, descriptor.h, false);
    const overlay = layer(descriptor.w, descriptor.h, true);
    insertNode(native, app);
    insertNode(native, overlay);
    roots2 = {
      native,
      app,
      overlay,
      viewport: Object.freeze({
        width: descriptor.w,
        height: descriptor.h
      })
    };
    return roots2;
  }
  function unmountAuxiliarySurface(ops) {
    const mounted = roots2;
    roots2 = null;
    if (!mounted)
      return;
    for (const child of mounted.native.children.splice(0)) {
      child.parent = null;
      ops.destroyNode(child.id);
    }
    releaseNativeRoot(mounted.native);
  }
  var auxiliaryListeners = new Set;
  function onAuxiliaryViewport(listener) {
    auxiliaryListeners.add(listener);
    return () => {
      auxiliaryListeners.delete(listener);
    };
  }
  function auxiliaryViewport() {
    return roots2?.viewport ?? null;
  }
  function hasAuxiliarySurface() {
    return roots2 !== null;
  }
  function getAuxiliarySurfaceRoots() {
    if (!roots2) {
      throw new Error("PocketJS: AuxiliarySurface requires a resolved display.auxiliary capability");
    }
    return roots2;
  }

  // ../../framework/src/resource-state.ts
  var PENDING2 = Object.freeze({
    status: "pending"
  });
  // ../../framework/src/primitives.ts
  function callRef(ref, node) {
    if (!ref)
      return;
    if (typeof ref === "function")
      ref(node);
    else if ("current" in ref)
      ref.current = node;
  }
  function spreadProps(el, props) {
    if ("children" in props)
      insert(el, () => props.children);
    if ("ref" in props)
      createRenderEffect(() => callRef(props.ref, el));
    let dynamic;
    for (const name in props) {
      if (name === "children" || name === "ref")
        continue;
      const own = Object.getOwnPropertyDescriptor(props, name);
      if (!own || own.get)
        (dynamic ??= []).push(name);
      else if (props[name] !== undefined)
        setProp(el, name, props[name]);
    }
    if (!dynamic)
      return;
    const names = dynamic, previous = [];
    createRenderEffect(() => {
      for (let i = 0;i < names.length; i++) {
        const value = props[names[i]];
        if (value === previous[i])
          continue;
        setProp(el, names[i], value, previous[i]);
        previous[i] = value;
      }
    });
  }
  function primitive(tag, props) {
    const el = createElement2(tag);
    if ($PROXY in props)
      spread(el, props, false);
    else
      spreadProps(el, props);
    callRef(props.nodeRef, el);
    return el;
  }
  function View(props) {
    return primitive("view", props);
  }
  // ../../framework/src/hot.ts
  var lastText = new WeakMap;
  var lastProp = new WeakMap;

  // ../../contracts/spec/net.ts
  var NET_MAX_REQUEST_BYTES = 64 * 1024;
  var NET_DEFAULT_RESPONSE_BYTES = 128 * 1024;
  var NET_MAX_RESPONSE_BYTES = 256 * 1024;
  var NET_MAX_HEADER_BYTES = 8 * 1024;

  // ../../framework/src/platform.ts
  var features = typeof { "display.viewport.live": true, "text.glyphs.baked": true } === "object" && { "display.viewport.live": true, "text.glyphs.baked": true } !== null ? Object.freeze({
    ...{ "display.viewport.live": true, "text.glyphs.baked": true }
  }) : Object.freeze({});
  var platform = Object.freeze({
    target: "web-app",
    pixelRatio: Number.isInteger(1) ? 1 : 1,
    features,
    httpResponseBytes: Number.isInteger(262144) && 262144 >= NET_MAX_RESPONSE_BYTES ? 262144 : NET_MAX_RESPONSE_BYTES
  });
  function hasFeature(feature) {
    return platform.features[feature] === true;
  }

  // ../../framework/src/tiles.ts
  var parsed = new Map;

  // ../../framework/src/deepzoom.ts
  var TICK_SCALE = 60 / TICKS_PER_SECOND;
  var perTick = (at60) => TICK_SCALE === 1 ? at60 : at60 ** TICK_SCALE;
  var PAN_SPEED = 7 * TICK_SCALE;
  var DPAD_SPEED = 5 * TICK_SCALE;
  var ZOOM_STEP = perTick(1.035);
  var VEL_APPROACH = TICK_SCALE === 1 ? 0.35 : 1 - perTick(1 - 0.35);
  var VEL_DECAY = perTick(0.88);
  // ../../framework/src/components.ts
  function renderPortalChild(child) {
    if (typeof child === "function")
      return child();
    return child;
  }
  function AuxiliarySurface(props) {
    let host;
    let dispose;
    onMount(() => {
      const surface = getAuxiliarySurfaceRoots();
      host = createElement2("view");
      setProp(host, "style", {
        width: surface.viewport.width,
        height: surface.viewport.height,
        overflow: ENUMS.Overflow.Hidden
      }, undefined);
      insertNode(surface.app, host);
      dispose = render(() => renderPortalChild(props.children), host);
    });
    onCleanup(() => {
      dispose?.();
      if (host?.parent)
        detachNode(host.parent, host);
    });
    return null;
  }

  // ../../framework/src/devtools.ts
  var TAPE_CAP = 36000;
  var MOTION_TAPE_CAP = 600;
  var TOUCH_CHUNK_BITS = 7;
  var TOUCH_CHUNK_SIZE = 1 << TOUCH_CHUNK_BITS;
  function createTouchRing(surfaces = false) {
    return {
      pages: [],
      pageCount: 0,
      surfaces
    };
  }
  function writeTouch(ring, at, value, limit) {
    const page = at >>> TOUCH_CHUNK_BITS;
    const slot = at & TOUCH_CHUNK_SIZE - 1;
    let chunk = ring.pages[page];
    if (!value) {
      if (chunk?.sizes[slot]) {
        chunk.sizes[slot] = 0;
        if (--chunk.occupied === 0) {
          ring.pages[page] = undefined;
          if (--ring.pageCount === 0)
            ring.pages = [];
        }
      }
      return;
    }
    const length = Math.min(value.length, limit);
    if (!chunk) {
      let stride = 1;
      while (stride < length)
        stride *= 2;
      chunk = ring.pages[page] = {
        sizes: new Uint8Array(TOUCH_CHUNK_SIZE),
        words: ring.surfaces ? new Uint8Array(TOUCH_CHUNK_SIZE * stride) : new Float64Array(TOUCH_CHUNK_SIZE * stride),
        stride,
        occupied: 0
      };
      ring.pageCount++;
    } else if (length > chunk.stride) {
      let stride = chunk.stride;
      while (stride < length)
        stride *= 2;
      const words = ring.surfaces ? new Uint8Array(TOUCH_CHUNK_SIZE * stride) : new Float64Array(TOUCH_CHUNK_SIZE * stride);
      for (let frame = 0;frame < TOUCH_CHUNK_SIZE; frame++) {
        for (let word = 0;word < chunk.sizes[frame] - 1; word++) {
          words[frame * stride + word] = chunk.words[frame * chunk.stride + word];
        }
      }
      chunk.words = words;
      chunk.stride = stride;
    }
    if (!chunk.sizes[slot])
      chunk.occupied++;
    chunk.sizes[slot] = length + 1;
    for (let word = 0;word < length; word++) {
      chunk.words[slot * chunk.stride + word] = ring.surfaces ? value[word] === 1 ? 1 : 0 : value[word];
    }
  }
  function readTouch(ring, at) {
    const chunk = ring.pages[at >>> TOUCH_CHUNK_BITS];
    const slot = at & TOUCH_CHUNK_SIZE - 1;
    const size = chunk?.sizes[slot];
    if (!size)
      return null;
    const value = new Array(size - 1);
    for (let word = 0;word < value.length; word++)
      value[word] = chunk.words[slot * chunk.stride + word];
    return value;
  }
  var TREE_THROTTLE = 30;
  var STATS_EVERY = 30;
  var state = {
    ops: null,
    transport: null,
    app: undefined,
    frame: 0,
    tape: new Uint16Array(TAPE_CAP),
    tapeAnalog: new Uint16Array(TAPE_CAP),
    tapeRightAnalog: null,
    tapeTouch: null,
    tapeTouchSurfaces: null,
    tapeAxes: null,
    tapeMotion: null,
    tapeStart: 0,
    tapeLen: 0,
    tapeFirstFrame: 0,
    replayMasks: null,
    replayAnalog: null,
    replayRightAnalog: null,
    replayTouch: null,
    replayTouchSurfaces: null,
    replayAxes: null,
    replayMotion: null,
    replayAt: 0,
    paused: false,
    stepQueued: 0,
    inspectReportId: null,
    inspectAskedAt: 0,
    treeDirty: true,
    treeSentAt: -TREE_THROTTLE,
    saidHello: false,
    panelAttached: false,
    hostCalls: 0
  };
  function initDevtools(ops) {
    const g = globalThis;
    if (!g.console)
      g.console = {
        log() {},
        warn() {},
        error() {}
      };
    state.ops = ops;
    state.frame = 0;
    state.tapeStart = 0;
    state.tapeLen = 0;
    state.tapeFirstFrame = 0;
    state.tapeTouch = null;
    state.tapeRightAnalog = null;
    state.tapeTouchSurfaces = null;
    state.tapeAxes = null;
    state.tapeMotion = null;
    state.replayMasks = null;
    state.replayAnalog = null;
    state.replayRightAnalog = null;
    state.replayTouch = null;
    state.replayTouchSurfaces = null;
    state.replayAxes = null;
    state.replayMotion = null;
    state.paused = false;
    state.stepQueued = 0;
    state.inspectReportId = null;
    state.inspectAskedAt = 0;
    state.treeDirty = true;
    state.treeSentAt = -TREE_THROTTLE;
    state.saidHello = false;
    state.panelAttached = false;
    state.hostCalls = 0;
    state.app = globalThis.__pocketApp;
    const injected = globalThis.__pocketDevtoolsTransport;
    if (injected) {
      state.transport = injected;
    } else if (ops.__dbgActive?.() && ops.__dbgPoll && ops.__dbgSend) {
      state.transport = {
        send: (l) => ops.__dbgSend(l),
        recv: () => ops.__dbgPoll(),
        everyFrames: 10,
        listening: ops.__dbgConnected ? () => ops.__dbgConnected() : undefined,
        log: ops.__dbgLog ? (level, text) => ops.__dbgLog(level, text) : undefined
      };
    } else {
      state.transport = null;
    }
    if (state.transport) {
      setTreeMutationHook(() => {
        state.treeDirty = true;
      });
    } else {
      setTreeMutationHook(null);
    }
    bridgeConsole();
    globalThis.__pocketDevtools = api;
  }
  function wrapFrameHandler(h) {
    return (buttons, analogArg, touchArg, hitsArg, touchSurfacesArg, rightAnalogArg, axisDeltasArg, motionArg, textArg, pointerArg, touchPositionsArg) => {
      state.hostCalls++;
      if (state.transport) {
        pollTransport();
        flushInspectReport();
      }
      let mask = buttons;
      let analog = analogArg === undefined ? ANALOG_CENTER : analogArg & 65535;
      let rightAnalog = rightAnalogArg === undefined ? ANALOG_CENTER : rightAnalogArg & 65535;
      let touch = touchArg;
      let hits = hitsArg;
      let touchSurfaces = touchSurfacesArg;
      let axisDeltas = axisDeltasArg;
      let motion = motionArg;
      let pointer = pointerArg;
      let touchPositions = touchPositionsArg;
      if (state.replayMasks) {
        if (state.replayAt < state.replayMasks.length) {
          if (state.paused && state.stepQueued <= 0)
            return;
          axisDeltas = state.replayAxes?.[state.replayAt] ?? EMPTY_AXIS_DELTAS;
          motion = state.replayMotion?.[state.replayAt] ?? null;
          mask = state.replayMasks[state.replayAt];
          analog = state.replayAnalog ? state.replayAnalog[state.replayAt] : ANALOG_CENTER;
          rightAnalog = state.replayRightAnalog ? state.replayRightAnalog[state.replayAt] : ANALOG_CENTER;
          touch = state.replayTouch ? state.replayTouch[state.replayAt] : undefined;
          touchSurfaces = state.replayTouchSurfaces ? state.replayTouchSurfaces[state.replayAt] : undefined;
          hits = undefined;
          pointer = null;
          touchPositions = undefined;
          state.replayAt++;
        } else {
          state.replayMasks = null;
          state.replayAnalog = null;
          state.replayRightAnalog = null;
          state.replayTouch = null;
          state.replayTouchSurfaces = null;
          state.replayAxes = null;
          state.replayMotion = null;
          send({
            t: "replayDone",
            frame: state.frame
          });
        }
      }
      if (state.paused) {
        if (state.stepQueued <= 0)
          return;
        state.stepQueued--;
        state.ops?.debugStep?.();
      }
      axisDeltas = __takeAxisDeltas(axisDeltas);
      motion = __takeMotionState(motion);
      recordMask(mask, analog, touch, touchSurfaces, rightAnalog, axisDeltas, motion);
      state.frame++;
      try {
        h(mask, analog, touch, hits, touchSurfaces, rightAnalog, axisDeltas, motion, textArg, pointer, touchPositions);
      } catch (e) {
        send({
          t: "error",
          frame: state.frame,
          message: e instanceof Error ? e.message : String(e),
          stack: e instanceof Error ? e.stack : undefined
        });
        throw e;
      }
      if (state.transport)
        afterFrame();
    };
  }
  function recordMask(mask, analog, touch, touchSurfaces, rightAnalog, axisDeltas, motion) {
    const axes = axisDeltas?.length ? axisDeltas.map((value) => ({
      ...value
    })) : null;
    if (axes && !state.tapeAxes)
      state.tapeAxes = new Array(TAPE_CAP).fill(null);
    if (motion && !state.tapeMotion)
      state.tapeMotion = new Array(state.transport ? TAPE_CAP : MOTION_TAPE_CAP).fill(null);
    const right = rightAnalog ?? ANALOG_CENTER;
    if (right !== ANALOG_CENTER && !state.tapeRightAnalog)
      state.tapeRightAnalog = new Uint16Array(TAPE_CAP).fill(ANALOG_CENTER);
    const contacts = touch && touch.length > 0 ? touch : null;
    const contactCount = Math.min(contacts?.length ?? 0, 16);
    if (contacts && !state.tapeTouch) {
      state.tapeTouch = createTouchRing();
    }
    const surfaces = contacts && touchSurfaces ? touchSurfaces : null;
    if (surfaces && !state.tapeTouchSurfaces) {
      for (let word = 0;word < Math.min(surfaces.length, contactCount); word++) {
        if (surfaces[word] === 1) {
          state.tapeTouchSurfaces = createTouchRing(true);
          break;
        }
      }
    }
    const motionCap = state.tapeMotion?.length ?? 0;
    const limit = motionCap || TAPE_CAP;
    if (state.tapeLen >= limit) {
      const drop = state.tapeLen - limit + 1;
      for (let frame = 0;frame < drop; frame++) {
        const gone = (state.tapeStart + frame) % TAPE_CAP;
        if (state.tapeTouch)
          writeTouch(state.tapeTouch, gone, null, 0);
        if (state.tapeTouchSurfaces)
          writeTouch(state.tapeTouchSurfaces, gone, null, 0);
        if (state.tapeAxes)
          state.tapeAxes[gone] = null;
      }
      state.tapeStart = (state.tapeStart + drop) % TAPE_CAP;
      state.tapeFirstFrame += drop;
      state.tapeLen -= drop;
    }
    const at = (state.tapeStart + state.tapeLen) % TAPE_CAP;
    state.tape[at] = mask;
    state.tapeAnalog[at] = analog;
    if (state.tapeRightAnalog)
      state.tapeRightAnalog[at] = right;
    if (state.tapeTouch)
      writeTouch(state.tapeTouch, at, contacts, contactCount);
    if (state.tapeTouchSurfaces)
      writeTouch(state.tapeTouchSurfaces, at, surfaces, contactCount);
    if (state.tapeAxes)
      state.tapeAxes[at] = axes;
    if (state.tapeMotion)
      state.tapeMotion[(state.tapeFirstFrame + state.tapeLen) % motionCap] = motion ?? null;
    state.tapeLen++;
  }
  function rlePairs(ring) {
    const out = [];
    for (let i = 0;i < state.tapeLen; i++) {
      const v = ring[(state.tapeStart + i) % TAPE_CAP];
      const last = out[out.length - 1];
      if (last && last[0] === v)
        last[1]++;
      else
        out.push([v, 1]);
    }
    return out;
  }
  function exportTape() {
    const tape = {
      v: 1,
      app: state.app,
      frames: state.tapeLen,
      masks: rlePairs(state.tape),
      startFrame: state.tapeFirstFrame
    };
    const analog = rlePairs(state.tapeAnalog);
    if (analog.length > 1 || analog.length === 1 && analog[0][0] !== ANALOG_CENTER) {
      tape.analog = analog;
    }
    if (state.tapeRightAnalog) {
      const right = rlePairs(state.tapeRightAnalog);
      if (right.some(([value]) => value !== ANALOG_CENTER))
        tape.rightAnalog = right;
    }
    if (state.tapeTouch) {
      const touch = [];
      for (let i = 0;i < state.tapeLen; i++) {
        const contacts = readTouch(state.tapeTouch, (state.tapeStart + i) % TAPE_CAP);
        if (contacts)
          touch.push([i, contacts]);
      }
      if (touch.length > 0) {
        tape.v = 2;
        tape.touch = touch;
      }
    }
    if (state.tapeTouchSurfaces) {
      const touchSurfaces = [];
      for (let i = 0;i < state.tapeLen; i++) {
        const surfaces = readTouch(state.tapeTouchSurfaces, (state.tapeStart + i) % TAPE_CAP);
        if (surfaces)
          touchSurfaces.push([i, surfaces]);
      }
      if (touchSurfaces.length > 0) {
        tape.v = 3;
        tape.touchSurfaces = touchSurfaces;
      }
    }
    if (state.tapeAxes) {
      const axes = [];
      for (let i = 0;i < state.tapeLen; i++) {
        const deltas = state.tapeAxes[(state.tapeStart + i) % TAPE_CAP];
        if (deltas)
          axes.push([i, deltas.map((value) => ({
            ...value
          }))]);
      }
      if (axes.length) {
        tape.v = 4;
        tape.axes = axes;
      }
    }
    if (state.tapeMotion) {
      const motion = [];
      for (let i = 0;i < state.tapeLen; i++) {
        const estimate = state.tapeMotion[(state.tapeFirstFrame + i) % state.tapeMotion.length];
        if (estimate)
          motion.push([i, __copyMotionState(estimate)]);
      }
      if (motion.length) {
        tape.v = 5;
        tape.motion = motion;
      }
    }
    return tape;
  }
  function expandPairs(pairs, fill, total) {
    const out = new Uint16Array(total).fill(fill);
    let at = 0;
    for (const [v, n] of pairs) {
      out.fill(v, at, Math.min(at + n, total));
      at += n;
    }
    return out;
  }
  function expandTape(tape) {
    let total = 0;
    for (const [, n] of tape.masks)
      total += n;
    return expandPairs(tape.masks, 0, total);
  }
  function expandTapeAnalog(tape) {
    let total = 0;
    for (const [, n] of tape.masks)
      total += n;
    return expandPairs(tape.analog ?? [], ANALOG_CENTER, total);
  }
  function expandTapeRightAnalog(tape) {
    return expandPairs(tape.rightAnalog ?? [], ANALOG_CENTER, tape.masks.reduce((n, [, count]) => n + count, 0));
  }
  function expandTapeTouch(tape) {
    let total = 0;
    for (const [, n] of tape.masks)
      total += n;
    const out = new Array(total).fill(undefined);
    for (const [frame, contacts] of tape.touch ?? []) {
      if (frame >= 0 && frame < total)
        out[frame] = contacts;
    }
    return out;
  }
  function expandTapeAxes(tape) {
    const total = tape.masks.reduce((n, [, count]) => n + count, 0);
    const out = new Array(total).fill(undefined);
    for (const [frame, deltas] of tape.axes ?? []) {
      if (Number.isInteger(frame) && frame >= 0 && frame < total)
        out[frame] = deltas.map((value) => ({
          ...value
        }));
    }
    return out;
  }
  function expandTapeMotion(tape) {
    const total = tape.masks.reduce((n, [, count]) => n + count, 0);
    const out = new Array(total).fill(undefined);
    for (const [frame, estimate] of tape.motion ?? []) {
      if (Number.isInteger(frame) && frame >= 0 && frame < total)
        out[frame] = __copyMotionState(estimate);
    }
    return out;
  }
  function expandTapeTouchSurfaces(tape) {
    let total = 0;
    for (const [, n] of tape.masks)
      total += n;
    const out = new Array(total).fill(undefined);
    for (const [frame, surfaces] of tape.touchSurfaces ?? []) {
      if (frame >= 0 && frame < total)
        out[frame] = surfaces;
    }
    return out;
  }
  function send(msg) {
    try {
      state.transport?.send(JSON.stringify(msg));
    } catch {}
  }
  function pollTransport() {
    const t = state.transport;
    const every = t.everyFrames ?? 1;
    if (every > 1 && state.hostCalls % every !== 0)
      return;
    if (!state.saidHello) {
      state.saidHello = true;
      send({
        t: "hello",
        app: state.app,
        host: hostKind(),
        frame: state.frame
      });
    }
    for (let guard = 0;guard < 64; guard++) {
      const chunk = t.recv();
      if (!chunk)
        break;
      for (const line of chunk.split(`
`)) {
        if (line.trim())
          handleMessage(line);
      }
    }
  }
  function handleMessage(line) {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return;
    }
    const ops = state.ops;
    switch (msg.t) {
      case "inspect": {
        const id = typeof msg.id === "number" ? msg.id : 0;
        ops?.debugInspect?.(id);
        state.inspectReportId = id || null;
        state.inspectAskedAt = state.hostCalls;
        if (!id)
          send({
            t: "inspect",
            id: 0,
            rect: null
          });
        break;
      }
      case "pause":
        state.paused = true;
        state.stepQueued = 0;
        ops?.debugPause?.(true);
        sendStats();
        break;
      case "resume":
        state.paused = false;
        ops?.debugPause?.(false);
        sendStats();
        break;
      case "step":
        state.stepQueued += typeof msg.n === "number" && msg.n > 0 ? msg.n : 1;
        break;
      case "getTree":
        sendTree();
        break;
      case "eval": {
        let ok = true;
        let value;
        try {
          value = fmt((0, eval)(String(msg.code)));
        } catch (e) {
          ok = false;
          value = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
        }
        send({
          t: "evalResult",
          id: msg.id,
          ok,
          value
        });
        break;
      }
      case "dumpTape":
        send({
          t: "tape",
          tape: exportTape()
        });
        break;
      case "devStats": {
        let data = null;
        const raw = ops?.debugStats?.();
        if (raw) {
          try {
            data = JSON.parse(raw);
          } catch {
            data = null;
          }
        }
        send({
          t: "devStats",
          frame: state.frame,
          data
        });
        break;
      }
      case "screenshot": {
        if (ops?.__dbgShot?.()) {
          send({
            t: "screenshotRaw",
            file: "shot.raw",
            w: 480,
            h: 272,
            stride: 512,
            frame: state.frame
          });
        } else {
          send({
            t: "log",
            level: "warn",
            args: ["screenshot: not supported on this host"]
          });
        }
        break;
      }
      case "replay": {
        const tape = msg.tape;
        if (tape && Array.isArray(tape.masks)) {
          state.replayMotion = tape.motion ? expandTapeMotion(tape) : null;
          state.replayAxes = tape.axes ? expandTapeAxes(tape) : null;
          state.replayMasks = expandTape(tape);
          state.replayAnalog = tape.analog ? expandTapeAnalog(tape) : null;
          state.replayRightAnalog = tape.rightAnalog ? expandTapeRightAnalog(tape) : null;
          state.replayTouch = tape.touch ? expandTapeTouch(tape) : null;
          state.replayTouchSurfaces = tape.touchSurfaces ? expandTapeTouchSurfaces(tape) : null;
          state.replayAt = 0;
        }
        break;
      }
      default:
        break;
    }
  }
  function panelListening() {
    const listening = state.transport?.listening;
    return !listening || listening();
  }
  function afterFrame() {
    if (!panelListening()) {
      state.panelAttached = false;
      return;
    }
    if (!state.panelAttached) {
      state.panelAttached = true;
      state.treeDirty = true;
      state.treeSentAt = -TREE_THROTTLE;
    }
    if (state.treeDirty && state.frame - state.treeSentAt >= TREE_THROTTLE) {
      sendTree();
    }
    if (state.frame % STATS_EVERY === 0)
      sendStats();
  }
  function flushInspectReport() {
    const id = state.inspectReportId;
    if (id == null)
      return;
    const ops = state.ops;
    if (!ops?.debugRectXY || !ops.debugRectWH) {
      state.inspectReportId = null;
      return;
    }
    const xy = ops.debugRectXY();
    if (xy === -1) {
      if (state.hostCalls - state.inspectAskedAt > 60) {
        state.inspectReportId = null;
        send({
          t: "inspect",
          id,
          rect: null
        });
      }
      return;
    }
    const wh = ops.debugRectWH();
    state.inspectReportId = null;
    send({
      t: "inspect",
      id,
      rect: [xy << 16 >> 16, xy >> 16, wh & 65535, wh >> 16 & 65535]
    });
  }
  function sendStats() {
    send({
      t: "stats",
      frame: state.frame,
      nodes: countMountedNodes(),
      tapeLen: state.tapeLen,
      paused: state.paused
    });
  }
  function sendTree() {
    state.treeDirty = false;
    state.treeSentAt = state.frame;
    send({
      t: "tree",
      frame: state.frame,
      root: serializeMountedTree()
    });
  }
  function isTreeMirror(value) {
    if (value == null || typeof value !== "object")
      return false;
    const candidate = value;
    return typeof candidate.id === "number" && typeof candidate.type === "number";
  }
  function forEachTreeMirror(value, visit) {
    if (Array.isArray(value)) {
      for (const entry of value)
        forEachTreeMirror(entry, visit);
      return;
    }
    if (isTreeMirror(value)) {
      visit(value);
      return;
    }
    if (value != null && typeof value === "object") {
      const nodes = value.nodes;
      if (nodes !== undefined)
        forEachTreeMirror(nodes, visit);
    }
  }
  function forEachTreeChild(node, visit) {
    const children = Array.isArray(node.children) ? node.children : [];
    for (const child of children)
      forEachTreeMirror(child, visit);
  }
  function serializeNode(node) {
    const out = {
      i: node.id,
      t: node === rootMirror ? "root" : node.text === undefined ? tagName(node) : "#text"
    };
    if (node.debugName)
      out.n = node.debugName;
    if (node.class)
      out.c = node.class;
    if (node.text)
      out.x = node.text.length > 80 ? node.text.slice(0, 79) + "…" : node.text;
    const kids = [];
    forEachTreeChild(node, (child) => {
      if (child.anchor)
        return;
      kids.push(serializeNode(child));
    });
    if (kids.length)
      out.k = kids;
    return out;
  }
  function namedSurfaceRoot(node, name) {
    const out = serializeNode(node);
    if (!out.n)
      out.n = name;
    return out;
  }
  function serializeMountedTree() {
    if (!hasAuxiliarySurface())
      return serializeNode(rootMirror);
    return {
      i: 0,
      t: "surfaces",
      v: 1,
      n: "Displays",
      k: [namedSurfaceRoot(rootMirror, "Primary display"), namedSurfaceRoot(getAuxiliarySurfaceRoots().native, "Auxiliary display")]
    };
  }
  function countNodes(node) {
    let n = 1;
    forEachTreeChild(node, (child) => {
      n += countNodes(child);
    });
    return n;
  }
  function countMountedNodes() {
    let count = countNodes(rootMirror);
    if (hasAuxiliarySurface())
      count += countNodes(getAuxiliarySurfaceRoots().native);
    return count;
  }
  function bridgeConsole() {
    const g = globalThis;
    if (!g.console)
      g.console = {};
    const c = g.console;
    const bridge = state.transport ? {
      send,
      listening: panelListening,
      log: state.transport.log
    } : {
      send() {},
      listening: () => false
    };
    if (c.__pocketBridge) {
      c.__pocketBridge.current = bridge;
      return;
    }
    if (!state.transport)
      return;
    const holder = {
      current: bridge
    };
    c.__pocketBridge = holder;
    for (const level of ["log", "warn", "error"]) {
      const original = c[level];
      c[level] = (...args) => {
        if (holder.current.listening())
          holder.current.send({
            t: "log",
            level,
            args: args.map((a) => fmt(a))
          });
        holder.current.log?.(level, args.map((a) => fmt(a)).join(" "));
        original?.apply(c, args);
      };
    }
  }
  function fmt(v, depth = 0) {
    if (v === undefined)
      return "undefined";
    if (v === null)
      return "null";
    const t = typeof v;
    if (t === "string") {
      const s = v;
      return depth === 0 ? clip(s) : JSON.stringify(clip(s));
    }
    if (t === "number" || t === "boolean" || t === "bigint")
      return String(v);
    if (t === "function") {
      const name = v.name;
      return name ? `[function ${name}]` : "[function]";
    }
    if (depth >= 3)
      return Array.isArray(v) ? "[…]" : "{…}";
    if (Array.isArray(v)) {
      const items = v.slice(0, 20).map((x) => fmt(x, depth + 1));
      if (v.length > 20)
        items.push(`… ${v.length - 20} more`);
      return `[${items.join(", ")}]`;
    }
    if (v instanceof Error)
      return `${v.name}: ${v.message}`;
    const entries = Object.entries(v).slice(0, 20);
    const body = entries.map(([k, x]) => `${k}: ${fmt(x, depth + 1)}`).join(", ");
    return `{${body}}`;
  }
  function clip(s) {
    return s.length > 200 ? s.slice(0, 199) + "…" : s;
  }
  function hostKind() {
    const ops = state.ops;
    if (typeof ops?.__host === "string")
      return ops.__host;
    if (ops?.__textures !== undefined)
      return "psp";
    if (typeof globalThis.document !== "undefined")
      return "web";
    return "headless";
  }
  var api = {
    get frame() {
      return state.frame;
    },
    dumpTape: () => exportTape(),
    replay: (tape) => {
      state.replayMotion = tape.motion ? expandTapeMotion(tape) : null;
      state.replayAxes = tape.axes ? expandTapeAxes(tape) : null;
      state.replayMasks = expandTape(tape);
      state.replayAnalog = tape.analog ? expandTapeAnalog(tape) : null;
      state.replayRightAnalog = tape.rightAnalog ? expandTapeRightAnalog(tape) : null;
      state.replayTouch = tape.touch ? expandTapeTouch(tape) : null;
      state.replayTouchSurfaces = tape.touchSurfaces ? expandTapeTouchSurfaces(tape) : null;
      state.replayAt = 0;
    }
  };

  // ../../framework/src/styles.ts
  var verbatim = new Map;
  var sortedAlias = new Map;
  function normalize(cls) {
    return cls.trim().replace(/\s+/g, " ");
  }
  function sortTokens(normalized) {
    return normalized.split(" ").sort().join(" ");
  }
  var ALIAS_AMBIGUOUS = -1;
  function registerStyles(table) {
    for (const key of Object.keys(table)) {
      const id = table[key];
      const norm = normalize(key);
      verbatim.set(norm, id);
      const sorted = sortTokens(norm);
      const prev = sortedAlias.get(sorted);
      sortedAlias.set(sorted, prev !== undefined && prev !== id ? ALIAS_AMBIGUOUS : id);
    }
  }
  function resolveStyle(cls) {
    const norm = normalize(cls);
    const hit = verbatim.get(norm);
    if (hit !== undefined)
      return hit;
    const alias = sortedAlias.get(sortTokens(norm));
    return alias === ALIAS_AMBIGUOUS ? undefined : alias;
  }

  // ../../framework/src/touch.ts
  var LEGACY_COORD_BITS = 9;
  var LEGACY_COORD_MASK = (1 << LEGACY_COORD_BITS) - 1;
  var LEGACY_ID_SHIFT = LEGACY_COORD_BITS * 2;
  var WIDE_MARKER = 2147483648;
  var WIDE_COORD_BITS = 10;
  var WIDE_COORD_MASK = (1 << WIDE_COORD_BITS) - 1;
  var WIDE_ID_SHIFT = WIDE_COORD_BITS * 2;
  var CANCEL_MARKER = 1073741824;
  var EMPTY = Object.freeze([]);
  var primarySnapshot = EMPTY;
  var auxiliarySnapshot = EMPTY;
  var allSnapshot = EMPTY;
  var cancelledSnapshot = EMPTY;
  function __setTouches(packed, hits, surfaces, positions) {
    cancelledSnapshot = EMPTY;
    if (!packed || packed.length === 0) {
      primarySnapshot = EMPTY;
      auxiliarySnapshot = EMPTY;
      allSnapshot = EMPTY;
      return;
    }
    const all = [], cancelled = [];
    for (let index = 0;index < Math.min(packed.length, 16); index++) {
      const value = packed[index];
      const output = value & CANCEL_MARKER ? cancelled : all;
      if (output.length >= 8)
        continue;
      const wide = (value & WIDE_MARKER) !== 0;
      const coordBits = wide ? WIDE_COORD_BITS : LEGACY_COORD_BITS;
      const coordMask = wide ? WIDE_COORD_MASK : LEGACY_COORD_MASK;
      const idShift = wide ? WIDE_ID_SHIFT : LEGACY_ID_SHIFT;
      const px = positions?.[index * 2], py = positions?.[index * 2 + 1];
      const exact = output === all && typeof px === "number" && typeof py === "number" && Number.isFinite(px) && Number.isFinite(py);
      output.push(Object.freeze({
        surface: surfaces?.[index] === 1 ? "auxiliary" : "primary",
        id: value >>> idShift & 255,
        x: exact ? px : value & coordMask,
        y: exact ? py : value >>> coordBits & coordMask,
        hit: hits?.[index]
      }));
    }
    cancelledSnapshot = Object.freeze(cancelled);
    allSnapshot = Object.freeze(all);
    primarySnapshot = Object.freeze(all.filter((contact) => contact.surface === "primary"));
    auxiliarySnapshot = Object.freeze(all.filter((contact) => contact.surface === "auxiliary"));
  }
  function __cancelledTouches() {
    return cancelledSnapshot;
  }
  function __allTouches() {
    return allSnapshot;
  }
  function __resetTouches() {
    cancelledSnapshot = EMPTY;
    primarySnapshot = EMPTY;
    auxiliarySnapshot = EMPTY;
    allSnapshot = EMPTY;
  }

  // ../../framework/src/gesture-core.ts
  var MAX_TRACKS = 8;
  var HIST = 8;
  var VELOCITY_WINDOW = 3;
  var DEFAULT_TAP_SLOP = 8;
  var DEFAULT_PAN_SLOP = 6;
  var DEFAULT_PINCH_SLOP = 10;
  var DEFAULT_LONG_PRESS_S = 0.5;
  var OBSERVING = 1;
  var TAP_DEAD = 2;
  var LONGPRESS_FIRED = 4;
  var PANNING = 8;
  var recognizers = [];
  var blockDepth = 0;
  var liveCount = 0;
  var tracks = Array.from({
    length: MAX_TRACKS
  }, (_, slot) => ({
    slot,
    used: false,
    present: false,
    surface: "primary",
    id: 0,
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
    dx: 0,
    dy: 0,
    fdx: 0,
    fdy: 0,
    vx: 0,
    vy: 0,
    downFrame: 0,
    frames: 0,
    histX: new Int16Array(HIST),
    histY: new Int16Array(HIST),
    histHead: 0,
    histLen: 0,
    owners: [],
    claimedBy: null
  }));
  var pinchScratch = {
    ax: 0,
    ay: 0,
    bx: 0,
    by: 0,
    cx: 0,
    cy: 0,
    span: 0,
    startSpan: 0,
    dspan: 0,
    fdspan: 0
  };
  function withinSubtree(node, ancestor) {
    let n = node;
    while (n) {
      if (n === ancestor)
        return true;
      n = n.parent;
    }
    return false;
  }
  function regionMatches(rec, x, y, hitBox) {
    if ((rec.opts.surface ?? "primary") !== hitBox.surface)
      return false;
    const region = rec.opts.region;
    if (!region)
      return true;
    const target = region.node?.();
    if (target) {
      if (hitBox.hit === undefined) {
        hitBox.hit = resolveTouchHit(x, y, hitBox.fact, hitBox.surface);
      }
      const hit = hitBox.hit;
      if (hit)
        return withinSubtree(hit, target);
    }
    const r = region.rect?.();
    if (!r)
      return false;
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  }
  function hasPinchHandlers(rec) {
    return !!(rec.opts.onPinchStart || rec.opts.onPinchMove || rec.opts.onPinchEnd);
  }
  function pinchSpan(axis, a, b) {
    if (axis === "y") {
      const d = a.y - b.y;
      return d < 0 ? -d : d;
    }
    if (axis === "x") {
      const d = a.x - b.x;
      return d < 0 ? -d : d;
    }
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function fillPinchScratch(rec, a, b) {
    const axis = rec.opts.axis ?? "any";
    const span = pinchSpan(axis, a, b);
    pinchScratch.ax = a.x;
    pinchScratch.ay = a.y;
    pinchScratch.bx = b.x;
    pinchScratch.by = b.y;
    pinchScratch.cx = (a.x + b.x) / 2;
    pinchScratch.cy = (a.y + b.y) / 2;
    pinchScratch.span = span;
    pinchScratch.startSpan = rec.baseSpan;
    pinchScratch.dspan = span - rec.baseSpan;
    pinchScratch.fdspan = span - rec.prevSpan;
  }
  function clearPinchPair(rec) {
    rec.pairA = -1;
    rec.pairB = -1;
  }
  function endPinch(rec) {
    if (rec.pinchA < 0)
      return;
    const a = tracks[rec.pinchA];
    const b = tracks[rec.pinchB];
    rec.pinchA = -1;
    rec.pinchB = -1;
    clearPinchPair(rec);
    fillPinchScratch(rec, a, b);
    rec.opts.onPinchEnd?.(pinchScratch);
  }
  function fireCancel(rec, t) {
    rec.flags[t.slot] = 0;
    if (t.claimedBy === rec)
      t.claimedBy = null;
    if (rec.pinchA === t.slot || rec.pinchB === t.slot)
      endPinch(rec);
    rec.opts.onCancel?.(t);
  }
  function claim(t, winner) {
    t.claimedBy = winner;
    for (const o of t.owners) {
      if (o !== winner && o.flags[t.slot] & OBSERVING)
        fireCancel(o, t);
    }
  }
  function releaseTrack(t) {
    for (const o of t.owners)
      o.flags[t.slot] = 0;
    t.owners.length = 0;
    t.claimedBy = null;
    t.used = false;
    liveCount--;
  }
  function beginTrack(t, surface, id, x, y, fact) {
    t.used = true;
    t.present = true;
    t.hit = fact;
    t.surface = surface;
    t.id = id;
    t.x = x;
    t.y = y;
    t.startX = x;
    t.startY = y;
    t.dx = 0;
    t.dy = 0;
    t.fdx = 0;
    t.fdy = 0;
    t.vx = 0;
    t.vy = 0;
    t.downFrame = virtualFrame();
    t.frames = 0;
    t.histX[0] = x;
    t.histY[0] = y;
    t.histHead = 1;
    t.histLen = 1;
    t.owners.length = 0;
    t.claimedBy = null;
    liveCount++;
    const hitBox = {
      hit: undefined,
      fact,
      surface
    };
    for (let i = recognizers.length - 1;i >= 0; i--) {
      const rec = recognizers[i];
      if (rec.disposed)
        continue;
      if (blockDepth > 0 && !rec.opts.allowWhenBlocked)
        continue;
      if (!regionMatches(rec, x, y, hitBox))
        continue;
      rec.flags[t.slot] = OBSERVING;
      t.owners.push(rec);
    }
    for (const o of t.owners)
      o.opts.onDown?.(t);
  }
  function updateTrack(t, x, y) {
    t.present = true;
    t.fdx = x - t.x;
    t.fdy = y - t.y;
    t.x = x;
    t.y = y;
    t.dx = x - t.startX;
    t.dy = y - t.startY;
    t.frames++;
    t.histX[t.histHead] = x;
    t.histY[t.histHead] = y;
    t.histHead = (t.histHead + 1) % HIST;
    if (t.histLen < HIST)
      t.histLen++;
    const k = Math.min(VELOCITY_WINDOW, t.histLen - 1);
    if (k <= 0) {
      t.vx = 0;
      t.vy = 0;
      return;
    }
    const hz = simulationHz();
    const last = (t.histHead - 1 + HIST) % HIST;
    const prev = (last - k + HIST) % HIST;
    t.vx = (t.histX[last] - t.histX[prev]) * hz / k;
    t.vy = (t.histY[last] - t.histY[prev]) * hz / k;
  }
  function recognizePinches() {
    for (let i = recognizers.length - 1;i >= 0; i--) {
      const rec = recognizers[i];
      if (rec.disposed || !hasPinchHandlers(rec))
        continue;
      if (rec.pinchA >= 0) {
        const a = tracks[rec.pinchA];
        const b = tracks[rec.pinchB];
        fillPinchScratch(rec, a, b);
        rec.opts.onPinchMove?.(pinchScratch);
        rec.prevSpan = pinchScratch.span;
        continue;
      }
      let a = null;
      let b = null;
      for (const t of tracks) {
        if (!t.used || !t.present || t.claimedBy)
          continue;
        if (!(rec.flags[t.slot] & OBSERVING))
          continue;
        if (!a)
          a = t;
        else if (!b)
          b = t;
        else
          break;
      }
      if (!a || !b) {
        clearPinchPair(rec);
        continue;
      }
      const axis = rec.opts.axis ?? "any";
      if (rec.pairA !== a.slot || rec.pairB !== b.slot) {
        rec.pairA = a.slot;
        rec.pairB = b.slot;
        rec.baseSpan = pinchSpan(axis, a, b);
        rec.baseCx = (a.x + b.x) / 2;
        rec.baseCy = (a.y + b.y) / 2;
        rec.prevSpan = rec.baseSpan;
        continue;
      }
      const span = pinchSpan(axis, a, b);
      const dspan = span - rec.baseSpan;
      const absDspan = dspan < 0 ? -dspan : dspan;
      const slop = rec.opts.pinchSlop ?? DEFAULT_PINCH_SLOP;
      if (absDspan <= slop)
        continue;
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      const travelX = cx - rec.baseCx;
      const travelY = cy - rec.baseCy;
      const travel = axis === "y" ? travelY < 0 ? -travelY : travelY : axis === "x" ? travelX < 0 ? -travelX : travelX : Math.sqrt(travelX * travelX + travelY * travelY);
      if (absDspan < travel)
        continue;
      rec.pinchA = a.slot;
      rec.pinchB = b.slot;
      rec.flags[a.slot] |= TAP_DEAD;
      rec.flags[b.slot] |= TAP_DEAD;
      claim(a, rec);
      claim(b, rec);
      fillPinchScratch(rec, a, b);
      rec.opts.onPinchStart?.(pinchScratch);
      rec.prevSpan = pinchScratch.span;
    }
  }
  function recognize(t) {
    const moved = t.fdx !== 0 || t.fdy !== 0;
    const adx = t.dx < 0 ? -t.dx : t.dx;
    const ady = t.dy < 0 ? -t.dy : t.dy;
    for (const rec of t.owners) {
      const f = rec.flags[t.slot];
      if (!(f & OBSERVING))
        continue;
      if (moved)
        rec.opts.onMove?.(t);
      const slop = rec.opts.tapSlop ?? DEFAULT_TAP_SLOP;
      if (!(f & TAP_DEAD) && (adx > slop || ady > slop)) {
        rec.flags[t.slot] |= TAP_DEAD;
      }
    }
    if (!t.claimedBy) {
      for (const rec of t.owners) {
        const f = rec.flags[t.slot];
        if (!(f & OBSERVING) || f & (TAP_DEAD | LONGPRESS_FIRED))
          continue;
        if (!rec.opts.onLongPress)
          continue;
        const deadline = Math.max(1, Math.round((rec.opts.longPressSeconds ?? DEFAULT_LONG_PRESS_S) * simulationHz()));
        if (t.frames < deadline)
          continue;
        rec.flags[t.slot] |= LONGPRESS_FIRED;
        rec.opts.onLongPress(t);
        claim(t, rec);
        break;
      }
    }
    if (!t.claimedBy) {
      for (const rec of t.owners) {
        const f = rec.flags[t.slot];
        if (!(f & OBSERVING) || f & PANNING)
          continue;
        if (!rec.opts.onPanStart && !rec.opts.onPanMove && !rec.opts.onPanEnd)
          continue;
        const slop = rec.opts.panSlop ?? DEFAULT_PAN_SLOP;
        if (adx <= slop && ady <= slop)
          continue;
        const axis = rec.opts.axis ?? "any";
        if (axis === "y" ? ady < adx : axis === "x" ? adx < ady : false) {
          continue;
        }
        rec.flags[t.slot] |= PANNING | TAP_DEAD;
        rec.opts.onPanStart?.(t);
        claim(t, rec);
        break;
      }
    }
    for (const rec of t.owners) {
      if ((rec.flags[t.slot] & (OBSERVING | PANNING)) === (OBSERVING | PANNING)) {
        rec.opts.onPanMove?.(t);
      }
    }
  }
  function finishTrack(t) {
    for (const rec of t.owners) {
      if (rec.pinchA === t.slot || rec.pinchB === t.slot)
        endPinch(rec);
    }
    for (const rec of t.owners) {
      const f = rec.flags[t.slot];
      if (!(f & OBSERVING))
        continue;
      rec.opts.onUp?.(t);
      if (f & PANNING)
        rec.opts.onPanEnd?.(t);
    }
    if (!t.claimedBy) {
      for (const rec of t.owners) {
        const f = rec.flags[t.slot];
        if (!(f & OBSERVING) || f & (TAP_DEAD | LONGPRESS_FIRED | PANNING))
          continue;
        if (!rec.opts.onTap)
          continue;
        rec.opts.onTap(t);
        break;
      }
    }
    releaseTrack(t);
  }
  function __runGestures() {
    const snap = __allTouches();
    if (snap.length === 0 && liveCount === 0)
      return;
    const cancelled = __cancelledTouches();
    for (const t of tracks) {
      if (t.used && cancelled.some((c) => c.surface === t.surface && c.id === t.id)) {
        for (const rec of t.owners)
          if (rec.flags[t.slot] & OBSERVING)
            fireCancel(rec, t);
        releaseTrack(t);
      } else if (t.used && !snap.some((c) => c.surface === t.surface && c.id === t.id))
        finishTrack(t);
      t.present = false;
    }
    for (const c of snap) {
      let found = null;
      for (const t of tracks) {
        if (t.used && t.surface === c.surface && t.id === c.id) {
          found = t;
          break;
        }
      }
      if (found) {
        updateTrack(found, c.x, c.y);
        continue;
      }
      let free = null;
      for (const t of tracks) {
        if (!t.used) {
          free = t;
          break;
        }
      }
      if (free)
        beginTrack(free, c.surface, c.id, c.x, c.y, c.hit);
    }
    for (const t of tracks) {
      if (t.used && !t.present)
        finishTrack(t);
    }
    recognizePinches();
    for (const t of tracks) {
      if (t.used && t.present)
        recognize(t);
    }
  }
  function cancelContactsFor(rec) {
    for (const t of tracks) {
      if (t.used && rec.flags[t.slot] & OBSERVING)
        fireCancel(rec, t);
    }
  }
  function attachGesture(opts) {
    const rec = {
      opts,
      disposed: false,
      flags: new Uint8Array(MAX_TRACKS),
      pairA: -1,
      pairB: -1,
      baseSpan: 0,
      baseCx: 0,
      baseCy: 0,
      prevSpan: 0,
      pinchA: -1,
      pinchB: -1
    };
    recognizers.push(rec);
    return {
      dispose() {
        if (rec.disposed)
          return;
        cancelContactsFor(rec);
        endPinch(rec);
        rec.disposed = true;
        const i = recognizers.lastIndexOf(rec);
        if (i >= 0)
          recognizers.splice(i, 1);
      },
      cancel() {
        if (!rec.disposed)
          cancelContactsFor(rec);
      },
      get panning() {
        for (const t of tracks) {
          if (t.used && rec.flags[t.slot] & PANNING)
            return true;
        }
        return false;
      },
      get pinching() {
        return rec.pinchA >= 0;
      }
    };
  }
  function resetGestures() {
    recognizers.length = 0;
    blockDepth = 0;
    liveCount = 0;
    for (const t of tracks) {
      t.used = false;
      t.present = false;
      t.owners.length = 0;
      t.claimedBy = null;
    }
  }

  // ../../framework/src/gesture.ts
  function createGesture(opts) {
    const handle = attachGesture(opts);
    onCleanup(() => handle.dispose());
    return handle;
  }

  // ../../framework/src/touch-activation.ts
  function installTouchActivation() {
    const install = (surface) => createGesture({
      surface,
      onDown: (c) => {
        const target = touchFocusable(c.x, c.y, c.hit, c.surface);
        if (target)
          setActiveNode(target);
      },
      onTap: (c) => {
        setActiveNode(null);
        const target = touchFocusable(c.x, c.y, c.hit, c.surface);
        if (target)
          pressNode(target);
      },
      onUp: () => setActiveNode(null),
      onCancel: () => setActiveNode(null)
    });
    const primary = install("primary");
    const auxiliary = install("auxiliary");
    return {
      dispose() {
        primary.dispose();
        auxiliary.dispose();
      },
      cancel() {
        primary.cancel();
        auxiliary.cancel();
      },
      get panning() {
        return primary.panning || auxiliary.panning;
      },
      get pinching() {
        return primary.pinching || auxiliary.pinching;
      }
    };
  }

  // ../../contracts/spec/input.ts
  var INPUT_CLASSES = {
    buttons: {
      bit: 1 << 0,
      constant: "BUTTONS",
      capabilities: ["input.buttons"]
    },
    "axis.absolute": {
      bit: 1 << 1,
      constant: "AXIS_ABSOLUTE",
      capabilities: ["input.analog.left", "input.analog.right"]
    },
    "axis.relative": {
      bit: 1 << 2,
      constant: "AXIS_RELATIVE",
      capabilities: ["input.axis.relative"]
    },
    pointer: {
      bit: 1 << 3,
      constant: "POINTER",
      capabilities: ["input.pointer", "input.scroll"]
    },
    contact: {
      bit: 1 << 4,
      constant: "CONTACT",
      capabilities: ["input.touch", "input.touch.auxiliary"]
    },
    text: {
      bit: 1 << 5,
      constant: "TEXT",
      capabilities: ["input.text", "input.ime"]
    },
    motion: {
      bit: 1 << 6,
      constant: "MOTION",
      capabilities: ["input.motion.gravity", "input.motion.inertial", "input.motion.geomagnetic"]
    }
  };
  var ABSOLUTE_AXES = {
    LEFT_X: 0,
    LEFT_Y: 1,
    RIGHT_X: 2,
    RIGHT_Y: 3
  };
  var TEXT_EVENT_KINDS = {
    KEY_DOWN: 0,
    KEY_UP: 1,
    COMMIT: 2,
    COMPOSITION: 3,
    COMPOSITION_END: 4
  };
  var constantName = (name) => name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toUpperCase();
  var INPUT_ABI_CONSTANTS = {
    ...Object.fromEntries(Object.values(INPUT_CLASSES).map((value) => [`POCKET_INPUT_CLASS_${value.constant}`, value.bit])),
    ...Object.fromEntries(Object.entries(BTN).map(([name, value]) => [`POCKET_BUTTON_${name}`, value])),
    POCKET_ANALOG_CENTER: ANALOG_CENTER,
    ...Object.fromEntries(Object.entries(ABSOLUTE_AXES).map(([name, value]) => [`POCKET_AXIS_${name}`, value])),
    ...Object.fromEntries(Object.entries(RelativeAxis).map(([name, value]) => [`POCKET_RELATIVE_AXIS_${constantName(name)}`, value])),
    ...Object.fromEntries(Object.entries(RelativeAxisUnits).map(([name, value]) => [`POCKET_RELATIVE_AXIS_${constantName(name)}`, value])),
    ...Object.fromEntries(Object.entries(TEXT_EVENT_KINDS).map(([name, value]) => [`POCKET_TEXT_${name}`, value])),
    ...Object.fromEntries(Object.entries(MotionLevel).map(([name, value]) => [`POCKET_MOTION_LEVEL_${constantName(name)}`, value])),
    ...Object.fromEntries(Object.entries(MotionQuality).map(([name, value]) => [`POCKET_MOTION_QUALITY_${constantName(name)}`, value])),
    ...Object.fromEntries(Object.entries(MotionReferenceFrame).map(([name, value]) => [`POCKET_MOTION_REFERENCE_${constantName(name)}`, value])),
    ...Object.fromEntries(Object.entries(MOTION_VALUES).map(([name, value]) => [`POCKET_MOTION_VALUE_${constantName(name)}`, value.id]))
  };

  // ../../framework/src/text-input.ts
  var hasTextInput = hasFeature("input.text");
  var handlers = [];
  var pending5 = [];
  function decodeTextEvent(record) {
    switch (record.kind) {
      case TEXT_EVENT_KINDS.KEY_DOWN:
      case TEXT_EVENT_KINDS.KEY_UP:
        return {
          kind: "key",
          key: record.text ?? "",
          pressed: record.kind === TEXT_EVENT_KINDS.KEY_DOWN,
          repeat: record.repeat === true
        };
      case TEXT_EVENT_KINDS.COMMIT:
        return {
          kind: "commit",
          text: record.text ?? ""
        };
      case TEXT_EVENT_KINDS.COMPOSITION:
        return {
          kind: "composition",
          text: record.text ?? "",
          selectionStart: record.selectionStart ?? 0,
          selectionEnd: record.selectionEnd ?? 0
        };
      case TEXT_EVENT_KINDS.COMPOSITION_END:
        return {
          kind: "compositionEnd"
        };
      default:
        return null;
    }
  }
  function __setTextEvents(records) {
    if (!records || records.length === 0) {
      pending5 = [];
      return;
    }
    const events = [];
    for (const record of records) {
      const event = decodeTextEvent(record);
      if (event)
        events.push(event);
    }
    pending5 = events;
  }
  function __dispatchTextEvents() {
    if (pending5.length === 0)
      return;
    const events = pending5;
    pending5 = [];
    for (const event of events) {
      for (let i = handlers.length - 1;i >= 0; i--) {
        if (handlers[i](event) === true)
          break;
      }
    }
  }
  function __resetTextInput() {
    handlers.length = 0;
    pending5 = [];
  }
  function onTextEvent(handler) {
    handlers.push(handler);
    return () => {
      const at = handlers.lastIndexOf(handler);
      if (at >= 0)
        handlers.splice(at, 1);
    };
  }

  // ../../framework/src/pointer.ts
  var scrolls = hasFeature("input.scroll");
  var hovers = hasFeature("input.pointer");
  var hovered = 0;
  function updateHover() {
    if (!hovers)
      return;
    const ops = peekOps();
    if (!ops?.setHover || !ops.hitTest)
      return;
    const id = current4 !== null && current4.surface === "primary" ? ops.hitTest(current4.x, current4.y) : 0;
    if (id === hovered)
      return;
    hovered = id;
    ops.setHover(id);
  }
  var ignore = () => {};
  var handlers2 = [];
  var current4 = null;
  var pending6 = null;
  var finite = (value) => typeof value === "number" && Number.isFinite(value);
  function __setPointer(record) {
    pending6 = null;
    if (!record || !finite(record.x) || !finite(record.y)) {
      current4 = null;
      updateHover();
      return;
    }
    const surface = record.surface === 1 ? "auxiliary" : "primary";
    current4 = Object.freeze({
      surface,
      x: record.x,
      y: record.y,
      buttons: (record.buttons ?? 0) >>> 0
    });
    updateHover();
    if (!scrolls)
      return;
    const dx = finite(record.scrollX) ? record.scrollX : 0;
    const dy = finite(record.scrollY) ? record.scrollY : 0;
    if (dx !== 0 || dy !== 0)
      pending6 = Object.freeze({
        surface,
        x: record.x,
        y: record.y,
        dx,
        dy
      });
  }
  function __dispatchScroll() {
    const event = pending6;
    if (event === null)
      return;
    pending6 = null;
    for (let i = handlers2.length - 1;i >= 0; i--) {
      if (handlers2[i](event) === true)
        break;
    }
  }
  function __resetPointer() {
    handlers2.length = 0;
    current4 = null;
    pending6 = null;
    hovered = 0;
  }
  function pointer() {
    return current4;
  }
  function onScroll(handler) {
    if (!scrolls)
      return ignore;
    handlers2.push(handler);
    return () => {
      const at = handlers2.lastIndexOf(handler);
      if (at >= 0)
        handlers2.splice(at, 1);
    };
  }

  // ../../framework/src/effects.ts
  var nextId = 1;
  var pending7 = new Map;
  var queue = [];
  function traceSink() {
    const s = globalThis.__pocketEffectTrace;
    return typeof s === "function" ? s : null;
  }
  function resetEffects() {
    nextId = 1;
    pending7.clear();
    queue = [];
  }
  function __drainEffects() {
    if (queue.length === 0)
      return;
    const batch = queue;
    queue = [];
    for (const {
      id,
      result
    } of batch) {
      const entry = pending7.get(id);
      if (!entry)
        continue;
      pending7.delete(id);
      traceSink()?.({
        t: "delivery",
        frame: virtualFrame(),
        id,
        kind: entry.kind
      });
      entry.onResult(result);
    }
  }

  // ../../framework/src/services.ts
  var pumps = new Set;
  function runServicePumps() {
    if (pumps.size === 0)
      return;
    for (const pump of pumps)
      pump();
  }

  // ../../framework/src/system-layers.ts
  var layers = [];
  var filter = null;
  var input = {
    buttons: 0,
    touches: undefined,
    hits: undefined,
    surfaces: undefined,
    pointer: undefined
  };
  function mountSystemLayers(ops) {
    const disposers = [];
    for (const layer of layers) {
      const dispose = layer(ops);
      if (dispose)
        disposers.push(dispose);
    }
    return () => {
      for (const dispose of disposers.splice(0).reverse())
        dispose();
      filter = null;
    };
  }
  function filterFrameInput(buttons, touches, hits, surfaces, pointer) {
    if (filter === null)
      return null;
    input.buttons = buttons;
    input.touches = touches;
    input.hits = hits;
    input.surfaces = surfaces;
    input.pointer = pointer;
    filter(input);
    return input;
  }

  // pocketjs-generated-styles:/private/tmp/vibe-pocket-runtime/framework/src/styles.generated.ts
  var STYLE_IDS = {
    grow: 0,
    "text-xs": 1,
    "text-xs font-bold": 2,
    "text-sm font-bold": 3,
    "text-xs font-mono": 4,
    "text-2xs": 5,
    "relative flex-col w-full h-full bg-slate-50 overflow-hidden": 6,
    "absolute inset-0 z-50 flex-col items-center justify-center": 7,
    "absolute inset-0 bg-slate-950": 8,
    "flex-col gap-2 w-[328] p-3 rounded-xl shadow-lg bg-white border-slate-200": 9,
    "absolute left-3 right-3 bottom-3 flex-row items-center justify-between px-2 py-1 rounded-lg shadow-md bg-white border-slate-200": 10,
    "flex-row flex-wrap": 11,
    transition: 12,
    hidden: 13,
    shadow: 14
  };

  // ../../framework/src/index.ts
  if (typeof globalThis.queueMicrotask !== "function") {
    globalThis.queueMicrotask = (fn) => {
      Promise.resolve().then(fn);
    };
  }
  var STYLES_KEY = "ui:styles";
  var FONT_PREFIX = "ui:font.";
  var IMG_PREFIX = "ui:img.";
  var SPRITE_PREFIX = "ui:sprite.";
  function globalOps() {
    return globalThis.ui;
  }
  function uploadPakImages(ops) {
    if (ops.__textures)
      return;
    for (const key of entries(IMG_PREFIX)) {
      const blob = get(key);
      let handle;
      if (ops.uploadImgEntry) {
        handle = ops.uploadImgEntry(blob);
      } else {
        const dv = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
        handle = ops.uploadTexture(blob.subarray(8), dv.getUint16(0, true), dv.getUint16(2, true), blob[4]);
      }
      if (handle >= 0)
        registerTexture(key.slice(IMG_PREFIX.length), handle);
    }
  }
  function uploadPakSprites(ops) {
    if (ops.__sprites)
      return;
    for (const key of entries(SPRITE_PREFIX)) {
      const blob = get(key);
      const dv = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
      const w = dv.getUint16(0, true);
      const h = dv.getUint16(2, true);
      const psm = blob[4];
      const frames = dv.getUint16(6, true);
      const cols = dv.getUint16(8, true);
      const step = dv.getUint16(10, true);
      const handle = ops.uploadTexture(blob.subarray(16), w, h, psm);
      if (handle >= 0) {
        registerSprite(key.slice(SPRITE_PREFIX.length), {
          handle,
          frames,
          cols,
          step
        });
      }
    }
  }
  function createLayer(style) {
    const layer = createElement2("view");
    setProp(layer, "style", style, undefined);
    return layer;
  }
  var appLayer = null;
  var overlayLayer = null;
  function resizeViewport(w, h) {
    if (!appLayer || !overlayLayer)
      return;
    setProp(appLayer, "style", {
      width: w,
      height: h,
      overflow: ENUMS.Overflow.Hidden
    }, undefined);
    setProp(overlayLayer, "style", {
      width: w,
      height: h,
      posType: ENUMS.PosType.Absolute,
      insetT: 0,
      insetR: 0,
      insetB: 0,
      insetL: 0,
      zIndex: 1000
    }, undefined);
    const ops = getOps();
    ops.__viewport = {
      w,
      h
    };
    publishViewport(w, h);
  }
  var runDeferredGestures = (defer) => withDeferredPress(defer, __runGestures);
  function render2(code, opts = {}) {
    const host = detectHost(opts.ops);
    installHost(host);
    setStyleResolver(resolveStyle);
    if (opts.styles)
      registerStyles(opts.styles);
    const nativeTextureTable = host.kind === "native" ? host.ops.__textures : undefined;
    if (host.kind === "native") {
      if (nativeTextureTable) {
        for (const key in nativeTextureTable) {
          registerTexture(key, nativeTextureTable[key]);
        }
      }
      const spr = host.ops.__sprites;
      if (spr) {
        for (const key in spr)
          registerSprite(key, spr[key]);
      }
    }
    if (host.kind === "injected" || nativeTextureTable === undefined) {
      if (opts.pak)
        loadPack(opts.pak);
      if (hasPack()) {
        for (const key of entries()) {
          if (key === STYLES_KEY) {
            host.ops.loadStyles?.(get(key));
          } else if (key.startsWith(FONT_PREFIX)) {
            host.ops.loadFontAtlas?.(get(key));
          }
        }
      }
    }
    const auxiliary = mountAuxiliarySurface(host.ops);
    const viewport = hostViewport(host.ops);
    const layerW = viewport?.w ?? SCREEN_W;
    const layerH = viewport?.h ?? SCREEN_H;
    const appRoot = createLayer({
      width: layerW,
      height: layerH,
      overflow: ENUMS.Overflow.Hidden
    });
    const overlayRoot = createLayer({
      width: layerW,
      height: layerH,
      posType: ENUMS.PosType.Absolute,
      insetT: 0,
      insetR: 0,
      insetB: 0,
      insetL: 0,
      zIndex: 1000,
      hitPass: 1
    });
    insertNode(rootMirror, appRoot);
    insertNode(rootMirror, overlayRoot);
    setOverlayRoot(overlayRoot);
    appLayer = appRoot;
    overlayLayer = overlayRoot;
    setInputRoot(appRoot);
    setHitRoot(rootMirror);
    setAuxiliaryHitRoot(auxiliary?.native ?? null);
    resetFrameHooks();
    resetGestures();
    installTouchActivation();
    resetClock();
    resetEffects();
    initDevtools(host.ops);
    installFrameHandler(wrapFrameHandler((buttons, analog, touches, hits, touchSurfaces, rightAnalog, axisDeltas, motion, text, pointer, touchPositions) => {
      __advanceClock();
      const filtered = filterFrameInput(buttons, touches, hits, touchSurfaces, pointer);
      if (filtered !== null) {
        if (filtered.touches !== touches)
          touchPositions = undefined;
        buttons = filtered.buttons;
        touches = filtered.touches;
        hits = filtered.hits;
        touchSurfaces = filtered.surfaces;
        pointer = filtered.pointer;
      }
      __setAnalog(analog, rightAnalog);
      __setTouches(touches, hits, touchSurfaces, touchPositions);
      __setTextEvents(text);
      __setPointer(pointer);
      runServicePumps();
      __drainEffects();
      __dispatchTextEvents();
      __dispatchScroll();
      runFrameHooks(buttons, axisDeltas, (defer) => handleFrame(buttons, defer), runDeferredGestures, motion);
      runSweep();
    }));
    const dispose = render(code, appRoot);
    const disposeSystemLayers = mountSystemLayers(host.ops);
    flushLifecycleHooks();
    const removeResizeViewportHook = installResizeViewportHook(resizeViewport);
    return () => {
      removeResizeViewportHook();
      disposeSystemLayers();
      __resetTouches();
      __resetTextInput();
      __resetPointer();
      resetGestures();
      dispose();
      disposeRootModelRegions();
      flushUnmountedHooks();
      setInputRoot(null);
      setHitRoot(null);
      setAuxiliaryHitRoot(null);
      setOverlayRoot(null);
      appLayer = null;
      overlayLayer = null;
      for (const child of rootMirror.children.splice(0)) {
        child.parent = null;
        host.ops.destroyNode(child.id);
      }
      unmountAuxiliarySurface(host.ops);
      runSweep();
    };
  }
  function mount(code, opts = {}) {
    const ops = opts.ops ?? globalOps();
    if (!ops) {
      throw new Error("PocketJS: mount() requires globalThis.ui or opts.ops");
    }
    if (opts.pak)
      loadPack(opts.pak);
    uploadPakImages(ops);
    uploadPakSprites(ops);
    const dispose = render2(code, {
      ops,
      styles: opts.styles ?? STYLE_IDS,
      pak: opts.pak
    });
    return dispose;
  }
  // ../../contracts/spec/platform-types.ts
  var TARGET_FORMS = ["takeover", "window", "widget", "kiosk", "embedded"];

  // ../../contracts/spec/modality.ts
  var ORIENTATIONS = ["landscape", "portrait", "square"];
  var TOUCH_MODALITIES = ["none", "primary", "auxiliary"];
  var POINTER_MODALITIES = ["none", "cursor", "pointer"];
  var TEXT_MODALITIES = ["osk", "keyboard"];
  var BUTTON_GLYPHS = {
    playstation: {
      circle: "○",
      cross: "×",
      triangle: "△",
      square: "□",
      start: "START",
      select: "SELECT",
      ltrigger: "L",
      rtrigger: "R"
    },
    letters: {
      circle: "A",
      cross: "B",
      triangle: "X",
      square: "Y",
      start: "START",
      select: "SELECT",
      ltrigger: "L",
      rtrigger: "R"
    }
  };
  var viewportSchema = {
    type: "array",
    items: {
      type: "integer",
      minimum: 1
    },
    minItems: 2,
    maxItems: 2
  };
  var modalityRequirementSchema = {
    type: "object",
    additionalProperties: false,
    properties: {
      screens: {
        type: "integer",
        minimum: 1,
        maximum: 2
      },
      touch: {
        enum: [...TOUCH_MODALITIES, "any"]
      },
      pointer: {
        enum: [...POINTER_MODALITIES, "any"]
      },
      buttons: {
        type: "boolean"
      },
      analog: {
        type: "integer",
        minimum: 0,
        maximum: 2
      },
      text: {
        enum: TEXT_MODALITIES
      },
      orientation: {
        enum: ORIENTATIONS
      },
      minScreen: viewportSchema,
      maxScreen: viewportSchema,
      form: {
        type: "array",
        items: {
          enum: TARGET_FORMS
        },
        minItems: 1,
        uniqueItems: true
      }
    }
  };
  var PORTABLE_MODALITY = {
    form: "takeover",
    screens: [{
      role: "primary",
      logical: [480, 272],
      orientation: "landscape",
      touch: false,
      resizable: false
    }],
    touch: "none",
    pointer: "cursor",
    buttons: true,
    analog: 1,
    text: "osk",
    glyphs: "playstation"
  };

  // ../../framework/src/modality.ts
  function freezeModality(value) {
    return Object.freeze({
      ...value,
      screens: Object.freeze(value.screens.map((screen) => Object.freeze({
        ...screen
      })))
    });
  }
  var modality = freezeModality(typeof { form: "window", screens: [{ role: "primary", logical: [800, 600], orientation: "landscape", touch: false, resizable: true }], touch: "none", pointer: "pointer", buttons: true, analog: 0, text: "keyboard", glyphs: "letters" } === "object" && { form: "window", screens: [{ role: "primary", logical: [800, 600], orientation: "landscape", touch: false, resizable: true }], touch: "none", pointer: "pointer", buttons: true, analog: 0, text: "keyboard", glyphs: "letters" } !== null ? { form: "window", screens: [{ role: "primary", logical: [800, 600], orientation: "landscape", touch: false, resizable: true }], touch: "none", pointer: "pointer", buttons: true, analog: 0, text: "keyboard", glyphs: "letters" } : PORTABLE_MODALITY);
  function screen(role = "primary") {
    return modality.screens.find((entry) => entry.role === role);
  }
  function surfaceHasTouch(surface = "primary") {
    return screen(surface)?.touch === true;
  }
  function glyph(button) {
    return BUTTON_GLYPHS[modality.glyphs][button];
  }
  // ../../framework/src/pocketui/core/commands.ts
  function normalizeChord(chord) {
    const parts = chord.split("+");
    const key = parts.pop() ?? "";
    const mods = new Set(parts.map((part) => part === "Ctrl" ? "Control" : part === "Cmd" || part === "Super" ? "Meta" : part === "Option" ? "Alt" : part));
    const order = ["Control", "Alt", "Shift", "Meta"].filter((mod) => mods.has(mod));
    return [...order, key.length === 1 ? key.toLowerCase() : key].join("+");
  }
  function bindCommands(scopes, options) {
    const all = [];
    const seen = new Set;
    for (let i = scopes.length - 1;i >= 0; i--) {
      for (const command of scopes[i].commands()) {
        if (seen.has(command.id))
          continue;
        seen.add(command.id);
        all.push(command);
      }
    }
    const buttons = {};
    const keys = new Map;
    const bar = [];
    const room = options.barRoom ?? 2;
    for (const command of all) {
      if (options.buttons && command.button && !command.disabled && !buttons[command.button])
        buttons[command.button] = command;
      if (options.keys && command.key && !command.disabled) {
        const chord = normalizeChord(command.key);
        if (!keys.has(chord))
          keys.set(chord, command);
      }
      if (options.bar && command.bar && bar.length < room)
        bar.push(command);
    }
    const menu = all.filter((command) => !bar.includes(command));
    return {
      all,
      buttons,
      keys,
      bar,
      menu
    };
  }
  function legendOf(bound, fixed = []) {
    const out = [...fixed];
    for (const intent of ["action", "option", "menu"]) {
      const command = bound.buttons[intent];
      if (command)
        out.push({
          intent,
          label: command.short ?? command.title
        });
    }
    return out;
  }

  // ../../framework/src/pocketui/ui/commands.ts
  var BUTTONS = {
    action: BTN.TRIANGLE,
    option: BTN.SQUARE,
    menu: BTN.START
  };
  var GLYPHS = {
    confirm: "circle",
    back: "cross",
    action: "triangle",
    option: "square",
    menu: "start"
  };
  function createCommandCenter(ui) {
    const [scopes, setScopes] = createSignal([]);
    const [backs, setBacks] = createSignal([]);
    const [focusTick, setFocusTick] = createSignal(0);
    let lastFocused = null;
    let lastVisible = false;
    let lastTyping = false;
    const padTypes = () => ui.input.textTarget() !== null && typeof getOps().textSession === "function";
    ui.root.frameHooks.add(() => {
      const focused = ui.input.focused();
      const visible = ui.input.focusVisible();
      const typing = padTypes();
      if (focused !== lastFocused || visible !== lastVisible || typing !== lastTyping) {
        lastFocused = focused;
        lastVisible = visible;
        lastTyping = typing;
        setFocusTick((n) => n + 1);
      }
    });
    const ordered = createMemo(() => {
      focusTick();
      const focused = ui.input.focused();
      const list = scopes();
      if (!focused)
        return list;
      const holds = (scope) => {
        const pane = scope.within?.();
        if (!pane)
          return false;
        for (let at = focused;at; at = at.parent)
          if (at === pane)
            return true;
        return false;
      };
      return [...list.filter((scope) => !holds(scope)), ...list.filter(holds)];
    });
    const bound = createMemo(() => {
      const idioms = ui.idioms();
      return bindCommands(ordered(), {
        buttons: ui.env().input.buttons,
        bar: idioms.commands.bar,
        keys: idioms.commands.shortcuts
      });
    });
    const canBack = createMemo(() => backs().some((entry) => entry.available?.() ?? true));
    const legend = createMemo(() => {
      focusTick();
      const fixed = [];
      if (padTypes())
        return [];
      const focused = ui.input.focused();
      const carried = ui.transfer?.carrying();
      if (carried) {
        fixed.push({
          intent: "confirm",
          label: "Drop"
        }, {
          intent: "back",
          label: "Put Back"
        });
        return fixed.map((entry) => ({
          glyph: glyph(GLYPHS[entry.intent]),
          label: entry.label
        }));
      }
      if (ui.input.focusVisible() && focused?.interactive)
        fixed.push({
          intent: "confirm",
          label: "Select"
        });
      if (canBack())
        fixed.push({
          intent: "back",
          label: "Back"
        });
      return legendOf(bound(), fixed).map((entry) => ({
        glyph: glyph(GLYPHS[entry.intent]),
        label: entry.label
      }));
    });
    const center = {
      bound,
      legend,
      run(id) {
        const command = bound().all.find((entry) => entry.id === id);
        if (!command || command.disabled)
          return false;
        command.run();
        return true;
      },
      back() {
        const list = backs();
        for (let i = list.length - 1;i >= 0; i--)
          if (list[i].handler())
            return true;
        return false;
      },
      canBack,
      push(scope) {
        setScopes((list) => [...list, scope]);
        return () => setScopes((list) => list.filter((entry) => entry !== scope));
      },
      pushBack(handler, available) {
        const entry = {
          handler,
          available
        };
        setBacks((list) => [...list, entry]);
        return () => setBacks((list) => list.filter((item) => item !== entry));
      },
      openMenu: null
    };
    ui.input.onButton((button) => {
      if (button & BTN.CROSS)
        return center.back();
      for (const intent of ["action", "option", "menu"]) {
        if (!(button & BUTTONS[intent]))
          continue;
        const command = bound().buttons[intent];
        if (command) {
          command.run();
          return true;
        }
        if (intent !== "action" && center.openMenu) {
          center.openMenu();
          return true;
        }
      }
      return false;
    });
    const stop = onTextEvent((event) => {
      if (event.kind !== "key" || !event.pressed)
        return false;
      if (event.key === "Escape")
        return center.back();
      const command = bound().keys.get(normalizeChord(event.key));
      if (!command)
        return false;
      command.run();
      return true;
    });
    if (getOwner())
      onCleanup(stop);
    return center;
  }
  var CommandContext = createContext();
  var CommandProvider = CommandContext.Provider;

  // ../../framework/src/pocketui/core/theme.ts
  var FACES = {
    body: {
      slot: 0,
      size: 12,
      line: 17
    },
    strong: {
      slot: 7,
      size: 12,
      line: 17,
      bold: true
    },
    title: {
      slot: 8,
      size: 14,
      line: 20,
      bold: true
    },
    caption: {
      slot: 19,
      size: 10,
      line: 13
    },
    mono: {
      slot: 16,
      size: 12,
      line: 16,
      mono: true
    }
  };
  var PIXEL_FACES = {
    body: {
      slot: 20,
      size: 11,
      line: 14
    },
    strong: {
      slot: 23,
      size: 11,
      line: 14,
      bold: true
    },
    title: {
      slot: 23,
      size: 11,
      line: 14,
      bold: true
    },
    caption: {
      slot: 20,
      size: 11,
      line: 13
    },
    mono: FACES.mono
  };
  var REST = {
    pressed: false,
    focused: false,
    hovered: false,
    disabled: false,
    selected: false,
    active: true,
    variant: undefined,
    tone: undefined
  };
  var NOTHING = {};
  function defineTheme(spec) {
    const {
      parts,
      glyphs,
      ...rest
    } = spec;
    return {
      ...rest,
      paint(part, state) {
        const entry = parts[part];
        if (!entry)
          return NOTHING;
        return typeof entry === "function" ? entry(state) : entry;
      },
      glyph: glyphs ?? (() => null)
    };
  }
  function inkOf(tone, ink, palette) {
    const key = tone === undefined || tone === "plain" ? "text" : tone;
    return ink?.[key] ?? palette[key];
  }
  // ../../framework/src/pocketui/ui/engine.ts
  function element(kind, props) {
    return {
      $$pui: true,
      kind,
      props,
      owner: getOwner()
    };
  }
  function isElement(value) {
    return typeof value === "object" && value !== null && value.$$pui === true;
  }
  function elementsOf(value, out = []) {
    if (Array.isArray(value))
      for (const item of value)
        elementsOf(item, out);
    else if (typeof value === "function")
      elementsOf(value(), out);
    else if (isElement(value))
      out.push(value);
    return out;
  }
  var NO_PAD = {
    t: 0,
    r: 0,
    b: 0,
    l: 0
  };
  function padOf(edges) {
    if (edges === undefined)
      return NO_PAD;
    if (typeof edges === "number")
      return edges === 0 ? NO_PAD : {
        t: edges,
        r: edges,
        b: edges,
        l: edges
      };
    if (edges.length === 2)
      return {
        t: edges[0],
        r: edges[1],
        b: edges[0],
        l: edges[1]
      };
    return {
      t: edges[0],
      r: edges[1],
      b: edges[2],
      l: edges[3]
    };
  }
  var clamp = (value, min, max) => {
    let out = value;
    if (max !== undefined && out > max)
      out = max;
    if (min !== undefined && out < min)
      out = min;
    return out;
  };

  class Instance {
    x = 0;
    y = 0;
    w = 0;
    h = 0;
    placed = false;
    fillW = false;
    fillH = false;
    grow = 0;
    hidden = false;
    pad = NO_PAD;
    pressed = false;
    focused = false;
    hovered = false;
    ticks = 0;
    decor = [];
    layers = NO_LAYERS;
    given = NO_LAYERS;
    nudgeX = 0;
    nudgeY = 0;
    dirty = true;
    cacheA = null;
    cacheB = null;
    frameStyle = {};
    paintStyle = {};
    constructor(props, parent, root, tag = "view") {
      this.props = props;
      this.parent = parent;
      this.root = root;
      this.node = createElement2(tag);
      this.box = tag === "view";
      setProp(this.node, "style", {
        posType: 1
      });
      let lookPad;
      if ("part" in props) {
        const [tick, setTick] = createSignal(0);
        this.bump = setTick;
        const look = createMemo(() => {
          const part = props.part;
          if (!part)
            return NO_PAINT;
          tick();
          return root.theme.paint(part, {
            pressed: this.pressed,
            focused: this.focused,
            hovered: this.hovered,
            disabled: props.disabled === true,
            selected: props.selected === true,
            active: props.active !== false,
            variant: props.variant,
            tone: props.tone
          });
        });
        this.look = look;
        lookPad = createMemo(() => look().pad, undefined, {
          equals: sameEdges
        });
      }
      createRenderEffect(() => {
        const width = props.width;
        const height = props.height;
        this.fixedW = typeof width === "number" ? width : undefined;
        this.fixedH = typeof height === "number" ? height : undefined;
        this.fillW = width === "fill";
        this.fillH = height === "fill";
        this.minW = props.minWidth;
        this.maxW = props.maxWidth;
        this.minH = props.minHeight;
        this.maxH = props.maxHeight;
        this.grow = props.grow ?? 0;
        this.alignSelf = props.alignSelf;
        this.anchor = props.anchor;
        this.pad = padOf(props.padding ?? lookPad?.());
        const hidden = props.hidden === true;
        if (hidden !== this.hidden) {
          this.hidden = hidden;
          this.style({
            display: hidden ? 1 : 0
          });
        }
        this.invalidate();
      });
    }
    mounted() {
      const props = this.props;
      createRenderEffect(() => this.paint());
      if (props.name)
        createRenderEffect(() => setProp(this.node, "debugName", props.name));
      if (props.ref)
        props.ref(this);
    }
    paint() {
      const props = this.props;
      const look = this.look ? this.look() : NO_PAINT;
      const next = {};
      let background = props.background ?? look.fill;
      let gradient = props.background === undefined ? look.gradient : undefined;
      if (this.focused && props.focusedBackground)
        background = props.focusedBackground, gradient = undefined;
      if (this.pressed && props.pressedBackground)
        background = props.pressedBackground, gradient = undefined;
      next.bgColor = background ?? CLEAR;
      if (gradient) {
        next.gradFrom = gradient[0];
        next.gradTo = gradient[gradient.length - 1];
        next.gradDir = GRAD_DIR[look.gradientDir ?? "down"];
        if (gradient.length === 3) {
          next.gradVia = gradient[1];
          next.gradViaPos = look.gradientMid ?? 0.5;
        } else
          next.gradViaPos = NaN;
      } else
        next.gradDir = NO_GRADIENT;
      const radius = props.radius ?? look.radius ?? 0;
      next.radius = radius;
      const borderColor = props.borderColor ?? look.border;
      const borderWidth = props.borderWidth ?? (borderColor !== undefined ? look.borderWidth ?? 1 : 0);
      let body;
      if (this.box && radius > 0 && borderColor !== undefined && borderWidth > 0 && (gradient ? gradient.every(opaque) : background !== undefined && opaque(background))) {
        body = {
          l: borderWidth,
          t: borderWidth,
          r: borderWidth,
          b: borderWidth,
          radius: Math.max(0, radius - borderWidth),
          fill: gradient ? undefined : background,
          gradient,
          gradientDir: look.gradientDir,
          gradientMid: look.gradientMid
        };
        next.bgColor = borderColor;
        next.gradDir = NO_GRADIENT;
        next.borderWidth = 0;
        next.borderColor = CLEAR;
      } else {
        next.borderWidth = borderWidth;
        next.borderColor = borderColor ?? CLEAR;
      }
      const bevel = radius > 0 ? undefined : look.bevel;
      next.bevelOuterLight = bevel?.outerLight ?? CLEAR;
      next.bevelOuterDark = bevel?.outerDark ?? CLEAR;
      next.bevelInnerLight = bevel?.innerLight ?? CLEAR;
      next.bevelInnerDark = bevel?.innerDark ?? CLEAR;
      next.bevelWidth = bevel?.width ?? 1;
      next.opacity = props.opacity ?? look.opacity ?? (props.disabled ? 0.45 : 1);
      next.overflow = props.clip ? 1 : 0;
      next.shadow = props.shadow ?? look.shadow ?? 0;
      next.translateX = (props.offset ? props.offset[0] : 0) + this.nudgeX;
      next.translateY = (props.offset ? props.offset[1] : 0) + this.nudgeY;
      this.style(next);
      if (this.look || body) {
        const under = look.under ?? NO_LAYERS;
        this.setLayers(body ? [body, ...under] : under);
        const nudge = look.nudge;
        const dx = nudge ? nudge[0] : 0;
        const dy = nudge ? nudge[1] : 0;
        for (const kid of this.kids())
          kid.nudge(dx, dy);
      }
    }
    nudge(dx, dy) {
      if (dx === this.nudgeX && dy === this.nudgeY)
        return;
      this.nudgeX = dx;
      this.nudgeY = dy;
      untrack(() => this.paint());
    }
    setLayers(given) {
      if (given === this.given)
        return;
      this.given = given;
      let layers = given;
      if (given.some(rimmed)) {
        const out = [];
        for (const layer of given) {
          if (!rimmed(layer)) {
            out.push(layer);
            continue;
          }
          const width = layer.borderWidth ?? 1;
          out.push({
            l: layer.l,
            t: layer.t,
            r: layer.r,
            b: layer.b,
            w: layer.w,
            h: layer.h,
            hFrac: layer.hFrac,
            radius: layer.radius,
            fill: layer.border,
            opacity: layer.opacity
          });
          out.push({
            ...layer,
            border: undefined,
            l: (layer.l ?? 0) + width,
            t: (layer.t ?? 0) + width,
            r: (layer.r ?? 0) + width,
            b: (layer.b ?? 0) + width,
            radius: Math.max(0, (layer.radius ?? 0) - width)
          });
        }
        layers = out;
      }
      this.layers = layers;
      if (!this.box)
        return;
      const decor = this.decor;
      while (decor.length > layers.length) {
        const node = decor.pop();
        if (node.parent)
          detachNode(node.parent, node);
      }
      while (decor.length < layers.length) {
        const node = createElement2("view");
        setProp(node, "style", {
          posType: 1,
          hitPass: 1
        });
        insertNode(this.node, node, this.node.children[decor.length] ?? null);
        decor.push(node);
      }
      for (let i = 0;i < layers.length; i++) {
        const layer = layers[i];
        const style = {
          bgColor: layer.fill ?? CLEAR,
          radius: layer.radius ?? 0,
          opacity: layer.opacity ?? 1
        };
        const gradient = layer.gradient;
        if (gradient) {
          style.gradFrom = gradient[0];
          style.gradTo = gradient[gradient.length - 1];
          style.gradDir = GRAD_DIR[layer.gradientDir ?? "down"];
          if (gradient.length === 3) {
            style.gradVia = gradient[1];
            style.gradViaPos = layer.gradientMid ?? 0.5;
          } else
            style.gradViaPos = NaN;
        } else
          style.gradDir = NO_GRADIENT;
        style.borderWidth = layer.border !== undefined ? layer.borderWidth ?? 1 : 0;
        style.borderColor = layer.border ?? CLEAR;
        const bevel = layer.radius ? undefined : layer.bevel;
        style.bevelOuterLight = bevel?.outerLight ?? CLEAR;
        style.bevelOuterDark = bevel?.outerDark ?? CLEAR;
        style.bevelInnerLight = bevel?.innerLight ?? CLEAR;
        style.bevelInnerDark = bevel?.innerDark ?? CLEAR;
        style.bevelWidth = bevel?.width ?? 1;
        setProp(decor[i], "style", style);
      }
      if (this.placed)
        this.placeLayers();
    }
    placeLayers() {
      const W = this.w;
      const H = this.h;
      for (let i = 0;i < this.decor.length; i++) {
        const layer = this.layers[i];
        const w = layer.w ?? Math.max(0, W - (layer.l ?? 0) - (layer.r ?? 0));
        const h = layer.h ?? (layer.hFrac !== undefined ? Math.round(H * layer.hFrac) : Math.max(0, H - (layer.t ?? 0) - (layer.b ?? 0)));
        const x = layer.l !== undefined ? layer.l : layer.r !== undefined ? W - layer.r - w : 0;
        const y = layer.t !== undefined ? layer.t : layer.b !== undefined ? H - layer.b - h : 0;
        setProp(this.decor[i], "style", {
          insetL: x,
          insetT: y,
          width: w,
          height: h
        });
      }
    }
    inkFor(tone) {
      const key = tone === undefined || tone === "plain" ? "text" : tone;
      for (let p = this;p; p = p.parent) {
        const ink = p.look?.().ink;
        if (ink && ink[key] !== undefined)
          return ink[key];
      }
      return inkOf(tone, undefined, this.root.theme.color);
    }
    roleFor() {
      for (let p = this;p; p = p.parent) {
        const role = p.look?.().text;
        if (role !== undefined)
          return role;
      }
      return "body";
    }
    style(next) {
      setProp(this.node, "style", next, this.paintStyle);
      this.paintStyle = {
        ...this.paintStyle,
        ...next
      };
    }
    measure(maxW, maxH) {
      if (this.hidden)
        return {
          w: 0,
          h: 0
        };
      const a = this.cacheA;
      if (a && a[0] === maxW && a[1] === maxH)
        return {
          w: a[2],
          h: a[3]
        };
      const b = this.cacheB;
      if (b && b[0] === maxW && b[1] === maxH)
        return {
          w: b[2],
          h: b[3]
        };
      const offerW = this.fixedW ?? clamp(maxW, undefined, this.maxW);
      const offerH = this.fixedH ?? clamp(maxH, undefined, this.maxH);
      const content = this.measureContent(offerW, offerH);
      const w = this.fixedW ?? (this.fillW && offerW !== Infinity ? offerW : clamp(Math.min(content.w, offerW), this.minW, this.maxW));
      const h = this.fixedH ?? (this.fillH && offerH !== Infinity ? offerH : clamp(Math.min(content.h, offerH), this.minH, this.maxH));
      this.cacheB = this.cacheA;
      this.cacheA = [maxW, maxH, w, h];
      return {
        w,
        h
      };
    }
    arrange(_w, _h) {}
    place(x, y, w, h) {
      const moved = x !== this.x || y !== this.y;
      const resized = w !== this.w || h !== this.h;
      if (moved || resized || !this.placed) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        const next = {
          insetL: x,
          insetT: y,
          width: w,
          height: h
        };
        setProp(this.node, "style", next, this.frameStyle);
        this.frameStyle = next;
        if (resized && this.decor.length > 0)
          this.placeLayers();
      }
      if (this.dirty || resized || !this.placed) {
        const first = !this.placed;
        this.placed = true;
        this.dirty = false;
        if (first && this.decor.length > 0)
          this.placeLayers();
        this.arrange(w, h);
      }
    }
    invalidate() {
      this.cacheA = null;
      this.cacheB = null;
      if (this.dirty && this.parent?.isDirty())
        return;
      this.dirty = true;
      if (this.parent)
        this.parent.invalidate();
      else
        this.root.schedule();
    }
    isDirty() {
      return this.dirty;
    }
    kids() {
      return NONE;
    }
    contentOffset() {
      return ORIGIN;
    }
    clips() {
      return this.props.clip === true;
    }
    frame() {
      let x = this.x;
      let y = this.y;
      for (let p = this.parent;p; p = p.parent) {
        const [ox, oy] = p.contentOffset();
        x += p.x + ox;
        y += p.y + oy;
      }
      return {
        x,
        y,
        w: this.w,
        h: this.h
      };
    }
    scrolls() {
      return this.scrollTarget() !== null;
    }
    claimPan(_dx, _dy) {
      return null;
    }
    claimDrag(_x, _y) {
      return null;
    }
    scrollTarget() {
      return null;
    }
    blocksHit() {
      return this.interactive || this.props.background !== undefined || this.props.part !== undefined || this.scrolls();
    }
    tapped(_x, _y) {
      this.props.onPress?.();
    }
    setPressed(pressed) {
      if (pressed === this.pressed)
        return;
      this.pressed = pressed;
      this.repaint();
    }
    repaint() {
      if (this.bump)
        this.bump(++this.ticks);
      else
        untrack(() => this.paint());
    }
    setHovered(hovered) {
      if (hovered === this.hovered)
        return;
      this.hovered = hovered;
      if (this.bump)
        this.bump(++this.ticks);
    }
    setFocused(focused) {
      if (focused === this.focused)
        return;
      this.focused = focused;
      this.repaint();
      this.props.onFocus?.(focused);
    }
    get interactive() {
      return !this.props.disabled && (this.props.onPress !== undefined || this.props.onLongPress !== undefined);
    }
    get takesFocus() {
      if (this.props.disabled || this.hidden)
        return false;
      return this.props.focusable ?? this.props.onPress !== undefined;
    }
    setDisposer(dispose) {
      this.disposer = dispose;
    }
    dispose() {
      this.root.forget(this);
      this.disposer?.();
      if (this.node.parent)
        detachNode(this.node.parent, this.node);
    }
  }
  var NONE = [];
  var NO_PAINT = {};
  var NO_LAYERS = [];
  var CLEAR = "#00000000";
  var GRAD_DIR = {
    up: 0,
    down: 1,
    left: 2,
    right: 3
  };
  var NO_GRADIENT = -1;
  var opaque = (color) => color.length <= 7 || color.slice(7).toLowerCase() === "ff";
  function rimmed(layer) {
    if (!layer.radius || layer.border === undefined || layer.l === undefined || layer.t === undefined || layer.r === undefined || layer.b === undefined)
      return false;
    return layer.gradient ? layer.gradient.every(opaque) : layer.fill !== undefined && opaque(layer.fill);
  }
  function sameEdges(a, b) {
    if (a === b)
      return true;
    if (typeof a !== "object" || typeof b !== "object" || a.length !== b.length)
      return false;
    for (let i = 0;i < a.length; i++)
      if (a[i] !== b[i])
        return false;
    return true;
  }
  var ORIGIN = [0, 0];
  function instantiate(el, parent, root, owner) {
    return runWithOwner(el.owner ?? owner, () => createRoot((dispose) => {
      const instance = el.kind(el.props, parent, root);
      instance.setDisposer(dispose);
      instance.mounted();
      return instance;
    }));
  }

  class Container extends Instance {
    list = [];
    live = new Map;
    constructor(props, parent, root) {
      super(props, parent, root);
      this.host = this.createHost();
    }
    mounted() {
      super.mounted();
      const props = this.props;
      const owner = getOwner();
      const resolved = children(() => props.children);
      createRenderEffect(() => {
        const elements = elementsOf(resolved());
        untrack(() => this.reconcile(this.adopt(elements), owner));
      });
      onCleanup(() => {
        for (const child of this.list)
          child.dispose();
        this.list = [];
        this.live.clear();
      });
    }
    adopt(elements) {
      return elements;
    }
    createHost() {
      return this.node;
    }
    reconcile(elements, owner) {
      const next = new Map;
      const list = [];
      for (const el of elements) {
        if (next.has(el))
          continue;
        const instance = this.live.get(el) ?? instantiate(el, this, this.root, owner);
        next.set(el, instance);
        list.push(instance);
      }
      for (const [el, instance] of this.live)
        if (!next.has(el))
          instance.dispose();
      this.live = next;
      this.list = list;
      let anchor;
      for (let i = list.length - 1;i >= 0; i--) {
        const node = list[i].node;
        if (node.parent !== this.host || getNextSibling(node) !== anchor)
          insertNode(this.host, node, anchor ?? null);
        anchor = node;
      }
      this.invalidate();
    }
    kids() {
      return this.list;
    }
  }

  class StackInstance extends Container {
    spacing = 0;
    justify = "start";
    sizes = [];
    constructor(props, parent, root, axis) {
      super(props, parent, root);
      this.axis = axis;
      this.align = axis === "v" ? "stretch" : "center";
      createRenderEffect(() => {
        this.spacing = props.spacing ?? 0;
        this.align = props.align ?? (axis === "v" ? "stretch" : "center");
        this.justify = props.justify ?? "start";
        this.invalidate();
      });
    }
    solve(main, cross) {
      const v = this.axis === "v";
      const list = this.list;
      const sizes = this.sizes;
      sizes.length = list.length;
      let used = 0;
      let shown = 0;
      let growing = 0;
      let across = 0;
      for (let i = 0;i < list.length; i++) {
        const child = list[i];
        if (child.hidden) {
          sizes[i] = {
            w: 0,
            h: 0
          };
          continue;
        }
        shown++;
        if (child.grow > 0 && main !== Infinity) {
          growing += child.grow;
          continue;
        }
        const room = main === Infinity ? Infinity : Math.max(0, main - used);
        const size = v ? child.measure(cross, Infinity) : child.measure(room, cross);
        sizes[i] = size;
        used += v ? size.h : size.w;
        across = Math.max(across, v ? size.w : size.h);
      }
      const gaps = shown > 1 ? this.spacing * (shown - 1) : 0;
      if (growing > 0) {
        let left = Math.max(0, main - used - gaps);
        let weight = growing;
        for (let i = 0;i < list.length; i++) {
          const child = list[i];
          if (child.hidden || !(child.grow > 0))
            continue;
          const share = weight > 0 ? Math.floor(left * child.grow / weight) : 0;
          left -= share;
          weight -= child.grow;
          const size = v ? child.measure(cross, share) : child.measure(share, cross);
          sizes[i] = v ? {
            w: size.w,
            h: share
          } : {
            w: share,
            h: size.h
          };
          used += share;
          across = Math.max(across, v ? size.w : size.h);
        }
      }
      return [used + gaps, across];
    }
    measureContent(maxW, maxH) {
      const pad = this.pad;
      const innerW = maxW === Infinity ? Infinity : Math.max(0, maxW - pad.l - pad.r);
      const innerH = maxH === Infinity ? Infinity : Math.max(0, maxH - pad.t - pad.b);
      const v = this.axis === "v";
      const [main, across] = v ? this.solve(innerH, innerW) : this.solve(innerW, innerH);
      return v ? {
        w: across + pad.l + pad.r,
        h: main + pad.t + pad.b
      } : {
        w: main + pad.l + pad.r,
        h: across + pad.t + pad.b
      };
    }
    arrange(w, h) {
      const pad = this.pad;
      const innerW = Math.max(0, w - pad.l - pad.r);
      const innerH = Math.max(0, h - pad.t - pad.b);
      const v = this.axis === "v";
      const main = v ? innerH : innerW;
      const cross = v ? innerW : innerH;
      const [used] = this.solve(main, cross);
      const list = this.list;
      const sizes = this.sizes;
      let shown = 0;
      for (const child of list)
        if (!child.hidden)
          shown++;
      const free = Math.max(0, main - used);
      let at = this.justify === "center" ? free / 2 : this.justify === "end" ? free : 0;
      const between = this.justify === "between" && shown > 1 ? free / (shown - 1) : 0;
      for (let i = 0;i < list.length; i++) {
        const child = list[i];
        if (child.hidden)
          continue;
        const size = sizes[i];
        const align = child.alignSelf ?? this.align;
        const length = v ? size.h : size.w;
        const breadth = align === "stretch" ? cross : Math.min(v ? size.w : size.h, cross);
        const start = align === "center" ? (cross - breadth) / 2 : align === "end" ? cross - breadth : 0;
        if (v)
          child.place(Math.round(pad.l + start), Math.round(pad.t + at), Math.round(breadth), Math.round(length));
        else
          child.place(Math.round(pad.l + at), Math.round(pad.t + start), Math.round(length), Math.round(breadth));
        at += length + this.spacing + between;
      }
    }
  }

  class LayerInstance extends Container {
    measureContent(maxW, maxH) {
      const pad = this.pad;
      const innerW = maxW === Infinity ? Infinity : Math.max(0, maxW - pad.l - pad.r);
      const innerH = maxH === Infinity ? Infinity : Math.max(0, maxH - pad.t - pad.b);
      let w = 0;
      let h = 0;
      for (const child of this.list) {
        if (child.hidden)
          continue;
        const size = child.measure(innerW, innerH);
        w = Math.max(w, size.w);
        h = Math.max(h, size.h);
      }
      return {
        w: w + pad.l + pad.r,
        h: h + pad.t + pad.b
      };
    }
    arrange(w, h) {
      const pad = this.pad;
      const innerW = Math.max(0, w - pad.l - pad.r);
      const innerH = Math.max(0, h - pad.t - pad.b);
      for (const child of this.list) {
        if (child.hidden)
          continue;
        const anchor = child.anchor;
        if (!anchor) {
          child.place(pad.l, pad.t, innerW, innerH);
          continue;
        }
        const size = child.measure(innerW, innerH);
        const cw = Math.min(size.w, innerW);
        const ch = Math.min(size.h, innerH);
        const x = anchor.endsWith("Leading") || anchor === "leading" ? 0 : anchor.endsWith("Trailing") || anchor === "trailing" ? innerW - cw : (innerW - cw) / 2;
        const y = anchor.startsWith("top") ? 0 : anchor.startsWith("bottom") ? innerH - ch : (innerH - ch) / 2;
        child.place(Math.round(pad.l + x), Math.round(pad.t + y), Math.round(cw), Math.round(ch));
      }
    }
  }
  var stackKind = (axis) => (props, parent, root) => new StackInstance(props, parent, root, axis);
  var VSTACK = stackKind("v");
  var HSTACK = stackKind("h");
  var ZSTACK = (props, parent, root) => new LayerInstance(props, parent, root);

  class UIRoot {
    layers = [];
    frameHooks = new Set;
    afterLayout = new Set;
    scheduled = false;
    flushing = false;
    passes = 0;
    constructor(host, width, height, theme) {
      this.host = host;
      this.width = width;
      this.height = height;
      const [read, write] = createSignal(theme);
      this.themeSignal = read;
      this.writeTheme = write;
    }
    get theme() {
      return this.themeSignal();
    }
    set theme(theme) {
      this.writeTheme(theme);
      this.schedule();
    }
    addLayer(el, owner) {
      const instance = instantiate(el, null, this, owner);
      insertNode(this.host, instance.node, null);
      this.layers.push(instance);
      this.schedule();
      return {
        instance,
        remove: () => {
          const at = this.layers.indexOf(instance);
          if (at >= 0)
            this.layers.splice(at, 1);
          instance.dispose();
          this.schedule();
        }
      };
    }
    resize(width, height) {
      if (width === this.width && height === this.height)
        return;
      this.width = width;
      this.height = height;
      for (const layer of this.layers)
        layer.invalidate();
      this.schedule();
    }
    schedule() {
      if (this.scheduled)
        return;
      this.scheduled = true;
      queueMicrotask(() => this.flush());
    }
    flush() {
      if (this.flushing)
        return;
      this.scheduled = false;
      this.flushing = true;
      try {
        let placed = false;
        for (let round = 0;round < 4; round++) {
          let any = false;
          for (const layer of this.layers) {
            if (!layer.isDirty() && layer.placed && layer.w === this.width && layer.h === this.height)
              continue;
            layer.measure(this.width, this.height);
            layer.place(0, 0, this.width, this.height);
            any = true;
          }
          if (!any)
            break;
          placed = true;
          this.passes++;
        }
        if (placed)
          for (const hook of this.afterLayout)
            hook();
      } finally {
        this.flushing = false;
      }
    }
    forget(instance) {
      this.onForget?.(instance);
    }
    hit(x, y) {
      const path = [];
      for (let i = this.layers.length - 1;i >= 0; i--) {
        if (hitInto(this.layers[i], x, y, path))
          break;
      }
      return path;
    }
  }
  function hitInto(instance, x, y, path) {
    if (instance.hidden || !instance.placed)
      return false;
    const lx = x - instance.x;
    const ly = y - instance.y;
    const inside = lx >= 0 && ly >= 0 && lx < instance.w && ly < instance.h;
    if (!inside && instance.clips())
      return false;
    const [ox, oy] = instance.contentOffset();
    const kids = instance.kids();
    for (let i = kids.length - 1;i >= 0; i--) {
      if (hitInto(kids[i], lx - ox, ly - oy, path)) {
        path.push(instance);
        return true;
      }
    }
    if (!inside || !instance.blocksHit())
      return false;
    path.push(instance);
    return true;
  }

  // ../../framework/src/pocketui/core/focus.ts
  var OVERLAP = 3;
  function pickFocus(from, direction, candidates) {
    const horizontal = direction === "left" || direction === "right";
    const forward = direction === "right" || direction === "down";
    const edge = horizontal ? forward ? from.x + from.w : from.x : forward ? from.y + from.h : from.y;
    const beamA = horizontal ? from.y : from.x;
    const beamB = horizontal ? from.y + from.h : from.x + from.w;
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0;i < candidates.length; i++) {
      const c = candidates[i];
      const near = horizontal ? forward ? c.x : c.x + c.w : forward ? c.y : c.y + c.h;
      const travel = forward ? near - edge : edge - near;
      if (travel < -OVERLAP)
        continue;
      const centre = horizontal ? c.x + c.w / 2 : c.y + c.h / 2;
      const fromCentre = horizontal ? from.x + from.w / 2 : from.y + from.h / 2;
      if (forward ? centre <= fromCentre : centre >= fromCentre)
        continue;
      const a = horizontal ? c.y : c.x;
      const b = horizontal ? c.y + c.h : c.x + c.w;
      const overlap = Math.min(b, beamB) - Math.max(a, beamA);
      const offset = overlap > 0 ? 0 : Math.max(a - beamB, beamA - b);
      if (offset > Math.max(0, travel) * 1.5 + 40)
        continue;
      const across = Math.abs((a + b) / 2 - (beamA + beamB) / 2);
      const score = (overlap > 0 ? 0 : 1e5) + Math.max(0, travel) * 4 + offset * 12 + across;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  }
  function firstFocus(candidates) {
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0;i < candidates.length; i++) {
      const c = candidates[i];
      const score = c.y * 4 + c.x;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  }

  // ../../framework/src/pocketui/ui/raster.ts
  var GRAIN = platform.pixelRatio;
  var SUB = 4;
  var KEEP = 48;
  var cache = new Map;
  var clock2 = 0;
  function canRaster() {
    return GRAIN >= 2 && typeof getOps().uploadImgEntry === "function";
  }
  function rgba(color) {
    const hex = color.slice(1);
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16), hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1];
  }
  function sideFor(points) {
    const wanted = Math.max(8, Math.ceil(points * GRAIN));
    let side = 8;
    while (side < wanted && side < 256)
      side *= 2;
    return side;
  }
  var turns = new WeakMap;
  function turnOf(shape) {
    let turn = turns.get(shape);
    if (!turn) {
      const angle = -(shape.rot ?? 0) * Math.PI / 180;
      turn = {
        cos: Math.cos(angle),
        sin: Math.sin(angle)
      };
      turns.set(shape, turn);
    }
    return turn;
  }
  function boundsOf(shape) {
    if (shape.tri) {
      const [ax, ay, bx, by, cx, cy] = shape.tri;
      return [Math.min(ax, bx, cx), Math.min(ay, by, cy), Math.max(ax, bx, cx), Math.max(ay, by, cy)];
    }
    const reach = shape.rot ? Math.hypot(shape.w, shape.h) / 2 : 0;
    const cx = shape.x + shape.w / 2;
    const cy = shape.y + shape.h / 2;
    return shape.rot ? [cx - reach, cy - reach, cx + reach, cy + reach] : [shape.x, shape.y, shape.x + shape.w, shape.y + shape.h];
  }
  function inside(shape, px, py) {
    if (shape.tri) {
      const [ax, ay, bx, by, cx, cy] = shape.tri;
      const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
      const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
      const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    }
    let x = px - (shape.x + shape.w / 2);
    let y = py - (shape.y + shape.h / 2);
    if (shape.rot) {
      const {
        cos,
        sin
      } = turnOf(shape);
      [x, y] = [x * cos - y * sin, x * sin + y * cos];
    }
    const within = (halfW, halfH, radius) => {
      const r = Math.max(0, Math.min(radius, halfW, halfH));
      const dx = Math.abs(x) - (halfW - r);
      const dy = Math.abs(y) - (halfH - r);
      if (dx <= 0 && dy <= 0)
        return true;
      if (dx > r || dy > r)
        return false;
      if (dx <= 0 || dy <= 0)
        return true;
      return dx * dx + dy * dy <= r * r;
    };
    const radius = shape.r ?? 0;
    if (!within(shape.w / 2, shape.h / 2, radius))
      return false;
    if (shape.ring)
      return !within(shape.w / 2 - shape.ring, shape.h / 2 - shape.ring, Math.max(0, radius - shape.ring));
    return true;
  }
  function entryOf(shapes, w, h, side, ink) {
    const out = new Uint8Array(8 + side * side * 4);
    out[0] = side & 255;
    out[1] = side >> 8;
    out[2] = side & 255;
    out[3] = side >> 8;
    out[4] = 3;
    out[5] = 2;
    const colours = shapes.map((shape) => rgba(shape.color ?? ink));
    const boxes = shapes.map((shape) => {
      const [x0, y0, x1, y1] = boundsOf(shape);
      return [Math.floor(x0 / w * side) - 1, Math.floor(y0 / h * side) - 1, Math.ceil(x1 / w * side) + 1, Math.ceil(y1 / h * side) + 1];
    });
    const samples = SUB * SUB;
    for (let ty = 0;ty < side; ty++) {
      for (let tx = 0;tx < side; tx++) {
        let r = 0;
        let g = 0;
        let b = 0;
        let a = 0;
        for (let i = 0;i < shapes.length; i++) {
          const shape = shapes[i];
          const box = boxes[i];
          if (tx < box[0] || ty < box[1] || tx > box[2] || ty > box[3])
            continue;
          let hits = 0;
          for (let sy = 0;sy < SUB; sy++) {
            const py = (ty + (sy + 0.5) / SUB) / side * h;
            for (let sx = 0;sx < SUB; sx++)
              if (inside(shape, (tx + (sx + 0.5) / SUB) / side * w, py))
                hits++;
          }
          if (hits === 0)
            continue;
          const colour = colours[i];
          const alpha = hits / samples * colour[3] * (shape.opacity ?? 1);
          const under = a * (1 - alpha);
          const total = alpha + under;
          r = (colour[0] * alpha + r * under) / total;
          g = (colour[1] * alpha + g * under) / total;
          b = (colour[2] * alpha + b * under) / total;
          a = total;
        }
        const at = 8 + (ty * side + tx) * 4;
        out[at] = Math.round(r);
        out[at + 1] = Math.round(g);
        out[at + 2] = Math.round(b);
        out[at + 3] = Math.round(a * 255);
      }
    }
    return out;
  }
  function acquire(key, make) {
    let entry = cache.get(key);
    if (!entry) {
      const handle = getOps().uploadImgEntry?.(make()) ?? -1;
      if (handle < 0)
        return null;
      entry = {
        handle,
        refs: 0,
        used: 0
      };
      cache.set(key, entry);
      if (cache.size > KEEP) {
        const idle = [...cache].filter(([name, held]) => held.refs === 0 && name !== key).sort((x, y) => x[1].used - y[1].used);
        for (const [name, held] of idle.slice(0, cache.size - KEEP)) {
          getOps().freeTexture?.(held.handle);
          cache.delete(name);
        }
      }
    }
    entry.refs++;
    entry.used = ++clock2;
    return key;
  }
  function textureOf(key) {
    return cache.get(key)?.handle ?? -1;
  }
  function release2(key) {
    const entry = key ? cache.get(key) : undefined;
    if (entry && entry.refs > 0)
      entry.refs--;
  }
  function markTexture(art, ink) {
    if (!canRaster() || art.w <= 0 || art.h <= 0)
      return null;
    const key = `m|${ink}|${art.w}x${art.h}|${JSON.stringify(art.shapes)}`;
    return acquire(key, () => entryOf(art.shapes, art.w, art.h, sideFor(Math.max(art.w, art.h)), ink));
  }
  function cornerTexture(radius, width, color) {
    if (!canRaster() || radius <= 0)
      return null;
    const key = `c|${color}|${radius}|${width}`;
    return acquire(key, () => entryOf([{
      x: 0,
      y: 0,
      w: radius * 2,
      h: radius * 2,
      r: radius,
      ring: width
    }], radius, radius, sideFor(radius), color));
  }
  function wantsRaster(art) {
    return art.shapes.some((shape) => shape.tri !== undefined || (shape.rot ?? 0) % 90 !== 0 || (shape.r ?? 0) > 0);
  }

  // ../../framework/src/pocketui/ui/input.ts
  var REPEAT_AFTER = 22;
  var REPEAT_EVERY = 5;
  var DPAD = [[BTN.UP, "up"], [BTN.DOWN, "down"], [BTN.LEFT, "left"], [BTN.RIGHT, "right"]];
  function contains(ancestor, instance) {
    for (let at = instance;at; at = at.parent)
      if (at === ancestor)
        return true;
    return false;
  }
  function collect2(instance, ox, oy, out, home, clip) {
    if (instance.hidden || !instance.placed)
      return;
    const x = ox + instance.x;
    const y = oy + instance.y;
    if (instance.takesFocus) {
      const seen = clip === null || x < clip.x + clip.w && y < clip.y + clip.h && x + instance.w > clip.x && y + instance.h > clip.y;
      if (seen)
        out.push({
          instance,
          rect: {
            x,
            y,
            w: instance.w,
            h: instance.h
          }
        });
    }
    let inner = clip;
    if (instance === home)
      inner = null;
    else if (instance.clips() && inner !== null) {
      const x0 = Math.max(inner.x, x);
      const y0 = Math.max(inner.y, y);
      inner = {
        x: x0,
        y: y0,
        w: Math.max(0, Math.min(inner.x + inner.w, x + instance.w) - x0),
        h: Math.max(0, Math.min(inner.y + inner.h, y + instance.h) - y0)
      };
    }
    const [cx, cy] = instance.contentOffset();
    for (const kid of instance.kids())
      collect2(kid, x + cx, y + cy, out, home, inner);
  }
  function attachInput(root, options) {
    let focused = null;
    let visible = false;
    const handlers = [];
    const ring = createElement2("view");
    let ringStyle = {};
    setProp(ring, "style", {
      posType: 1,
      opacity: 0,
      hitPass: 1,
      zIndex: 900
    });
    insertNode(root.host, ring, null);
    const ringSides = [];
    const ringCorners = [];
    for (let i = 0;i < 4; i++) {
      const side = createElement2("view");
      setProp(side, "style", {
        posType: 1,
        hitPass: 1,
        display: 1
      });
      insertNode(ring, side);
      ringSides.push(side);
      const corner = createElement2("image");
      setProp(corner, "style", {
        posType: 1,
        hitPass: 1,
        display: 1
      });
      insertNode(ring, corner);
      ringCorners.push(corner);
    }
    let ringShape = "";
    let ringKey = null;
    const onScreen = (instance) => {
      for (let at = instance;at.parent; at = at.parent)
        if (!at.parent.kids().includes(at))
          return false;
      return true;
    };
    const paintRing = () => {
      const theme = root.theme;
      const look = visible && focused !== null && focused.look ? focused.look() : undefined;
      const show = visible && focused !== null && focused.placed && theme.traits.focusRing && !focused.props.focusedBackground && look?.showsFocus !== true && onScreen(focused);
      const next = {
        opacity: show ? 1 : 0
      };
      if (show) {
        const paint = theme.paint("focus", REST);
        const out = typeof paint.pad === "number" ? paint.pad : 1;
        const rect = focused.frame();
        const w = rect.w + 2 * out;
        const h = rect.h + 2 * out;
        const width = paint.borderWidth ?? 2;
        const color = paint.border ?? theme.color.accent;
        const radius = Math.min(w / 2, h / 2, paint.radius ?? Math.max(0, (look?.radius ?? focused.props.radius ?? theme.metric.radius) + out));
        next.insetL = rect.x - out;
        next.insetT = rect.y - out;
        next.width = w;
        next.height = h;
        const key = radius >= 1 ? cornerTexture(radius, width, color) : null;
        const shape = `${w}|${h}|${width}|${radius}|${color}|${key !== null}`;
        if (key === null) {
          next.borderWidth = width;
          next.borderColor = color;
          next.radius = radius;
        } else {
          next.borderWidth = 0;
          next.radius = 0;
        }
        if (shape !== ringShape) {
          ringShape = shape;
          const sides = [[radius, 0, w - 2 * radius, width], [radius, h - width, w - 2 * radius, width], [0, radius, width, h - 2 * radius], [w - width, radius, width, h - 2 * radius]];
          const corners = [[0, 0, 1, 1], [w - radius, 0, -1, 1], [0, h - radius, 1, -1], [w - radius, h - radius, -1, -1]];
          for (let i = 0;i < 4; i++) {
            const [x, y, sw, sh] = sides[i];
            setProp(ringSides[i], "style", {
              insetL: x,
              insetT: y,
              width: Math.max(0, sw),
              height: Math.max(0, sh),
              bgColor: color,
              display: key === null || sw <= 0 || sh <= 0 ? 1 : 0
            });
            const [cx, cy, fx, fy] = corners[i];
            setProp(ringCorners[i], "style", {
              insetL: cx,
              insetT: cy,
              width: radius,
              height: radius,
              scaleX: fx,
              scaleY: fy,
              display: key === null ? 1 : 0
            });
            if (key !== null)
              getOps().setImage(ringCorners[i].id, textureOf(key));
          }
          release2(ringKey);
          ringKey = key;
        } else
          release2(key);
      }
      setProp(ring, "style", next, ringStyle);
      ringStyle = {
        ...ringStyle,
        ...next
      };
      if (root.host.children[root.host.children.length - 1] !== ring)
        insertNode(root.host, ring, null);
    };
    const setFocus = (next, show) => {
      if (next !== focused) {
        focused?.setFocused(false);
        focused = next;
      }
      visible = show;
      if (focused)
        focused.setFocused(show);
      if (focused && show)
        reveal(focused);
    };
    const reveal = (instance) => {
      let y = instance.y;
      const h = instance.h;
      for (let p = instance.parent;p; p = p.parent) {
        const target = p.scrollTarget();
        if (target) {
          target.reveal({
            y,
            h
          }, 12);
          y += p.y + p.contentOffset()[1];
        } else
          y += p.y;
      }
    };
    const scope = () => {
      if (api.trap && api.trap.placed)
        return api.trap;
      for (let i = root.layers.length - 1;i >= 0; i--) {
        const layer = root.layers[i];
        const found = [];
        collect2(layer, 0, 0, found, null, surfaceRect());
        if (found.length > 0)
          return layer;
      }
      return null;
    };
    const surfaceRect = () => ({
      x: 0,
      y: 0,
      w: root.width,
      h: root.height
    });
    const homeOf = (instance) => {
      for (let at = instance?.parent ?? null;at; at = at.parent)
        if (at.scrollTarget())
          return at;
      return null;
    };
    const move = (direction) => {
      const within = scope();
      if (!within)
        return false;
      const found = [];
      const origin = within.parent ? within.parent.frame() : {
        x: 0,
        y: 0
      };
      const [ox, oy] = within.parent ? within.parent.contentOffset() : [0, 0];
      collect2(within, origin.x + ox, origin.y + oy, found, focused && contains(within, focused) ? homeOf(focused) : null, surfaceRect());
      if (found.length === 0)
        return false;
      const rects = found.map((entry) => entry.rect);
      const current = focused && contains(within, focused) ? found.find((entry) => entry.instance === focused) : undefined;
      if (!current || !visible) {
        const auto = current ?? found.find((entry) => entry.instance.props.autoFocus);
        setFocus((auto ?? found[firstFocus(rects)]).instance, true);
        return true;
      }
      const at = pickFocus(current.rect, direction, rects);
      if (at < 0)
        return false;
      setFocus(found[at].instance, true);
      return true;
    };
    let held = 0;
    let heldFor = 0;
    let hovered = null;
    const hover = (point) => {
      const next = point ? root.hit(point.x, point.y).find((instance) => instance.interactive) ?? null : null;
      if (next === hovered)
        return;
      hovered?.setHovered(false);
      hovered = next;
      hovered?.setHovered(true);
      if (next && visible)
        setFocus(focused, false);
    };
    let pointing = false;
    const followPointer = () => {
      const now = pointer();
      if (now && now.surface === options.surface && now.buttons === 0) {
        pointing = true;
        hover(now);
      } else if (pointing) {
        pointing = false;
        hover(null);
      }
    };
    onCleanup(onScroll((event) => {
      if (event.surface !== options.surface || event.dy === 0)
        return false;
      for (const instance of root.hit(event.x, event.y)) {
        const target = instance.scrollTarget();
        if (!target || target.max() <= 0)
          continue;
        const room = event.dy > 0 ? target.max() - target.offset() : target.offset();
        if (room <= 0)
          continue;
        target.scroller.nudge(event.dy);
        return true;
      }
      return false;
    }));
    let pad = false;
    const press = (button, repeat) => {
      pad = true;
      for (const [mask, direction] of DPAD) {
        if (button & mask) {
          if (move(direction))
            return;
          let target = null;
          for (let p = focused;p && !target; p = p.parent)
            target = p.scrollTarget();
          if (target && (direction === "up" || direction === "down")) {
            target.scroller.nudge(direction === "down" ? 48 : -48);
            return;
          }
          break;
        }
      }
      if (button & BTN.CIRCLE && !repeat && visible && focused && api.onConfirm?.(focused))
        return;
      if (button & BTN.CIRCLE && !repeat && visible && focused?.interactive) {
        const target = focused;
        target.setPressed(true);
        target.tapped(-1, -1);
        pressedByButton = target;
        return;
      }
      for (let i = handlers.length - 1;i >= 0; i--)
        if (handlers[i](button, repeat))
          return;
    };
    let pressedByButton = null;
    const frame = (buttons) => {
      paintRing();
      followPointer();
      if (!options.buttons)
        return;
      if (text && getOps().textSession) {
        held = buttons;
        return;
      }
      const down = buttons & ~held;
      if (buttons !== 0 && buttons === held)
        heldFor++;
      else
        heldFor = 0;
      held = buttons;
      if (pressedByButton && !(buttons & BTN.CIRCLE)) {
        pressedByButton.setPressed(false);
        pressedByButton = null;
      }
      if (down) {
        for (let bit = 1;bit <= 32768; bit <<= 1)
          if (down & bit)
            press(bit, false);
      } else if (heldFor > REPEAT_AFTER && (heldFor - REPEAT_AFTER) % REPEAT_EVERY === 0) {
        for (const [mask] of DPAD)
          if (buttons & mask)
            press(mask, true);
      }
    };
    let pressTarget = null;
    let scrollTarget = null;
    let pan = null;
    let drag = null;
    let lifted = null;
    const releasePress = () => {
      pressTarget?.setPressed(false);
      pressTarget = null;
    };
    if (options.touch) {
      const handle = createGesture({
        surface: options.surface,
        axis: "any",
        onDown(c) {
          hover(null);
          pad = false;
          if (visible)
            setFocus(focused, false);
          const path = root.hit(c.x, c.y);
          let moving = false;
          for (const instance of path) {
            const target = instance.scrollTarget();
            if (target && target.scroller.state() === "fling") {
              target.scroller.stop();
              moving = true;
            }
          }
          lifted = null;
          pressTarget = moving ? null : path.find((instance) => instance.interactive) ?? null;
          pressTarget?.setPressed(true);
        },
        onTap(c) {
          const target = pressTarget ?? lifted;
          lifted = null;
          releasePress();
          if (target) {
            if (target.takesFocus)
              setFocus(target, false);
            const frame = target.frame();
            target.tapped(c.x - frame.x, c.y - frame.y);
          } else if (text)
            api.setTextTarget(null);
          if (target && text && target !== text.owner)
            api.setTextTarget(null);
        },
        onLongPress(c) {
          const target = pressTarget;
          if (!target)
            return;
          const carried = api.onLift?.(target, c.x, c.y) ?? null;
          if (carried) {
            drag = carried;
            releasePress();
            return;
          }
          if (target.props.onLongPress) {
            releasePress();
            target.props.onLongPress();
          }
        },
        onMove(c) {
          drag?.move(c.x, c.y);
        },
        onPanStart(c) {
          if (drag)
            return;
          releasePress();
          const path = root.hit(c.startX, c.startY);
          const vertical = Math.abs(c.dy) >= Math.abs(c.dx);
          scrollTarget = null;
          const first = path[0];
          if (first) {
            const frame = first.frame();
            pan = first.claimDrag(c.startX - frame.x, c.startY - frame.y);
            if (pan)
              return;
          }
          if (vertical) {
            for (const instance of path) {
              const target = instance.scrollTarget();
              if (target && target.max() > 0) {
                scrollTarget = target;
                break;
              }
            }
          } else {
            for (const instance of path) {
              pan = instance.claimPan(c.dx, c.dy);
              if (pan)
                break;
            }
          }
          scrollTarget?.scroller.beginDrag();
        },
        onPanMove(c) {
          if (drag)
            return drag.move(c.x, c.y);
          if (pan)
            return pan.move(c.dx, c.dy);
          scrollTarget?.scroller.drag(-c.fdy);
        },
        onPanEnd(c) {
          if (drag) {
            drag.end(c.x, c.y, false);
            drag = null;
            return;
          }
          if (pan) {
            pan.end(c.vx, c.vy, false);
            pan = null;
            return;
          }
          scrollTarget?.scroller.endDrag(-c.vy);
          scrollTarget = null;
        },
        onUp(c) {
          if (drag) {
            drag.end(c.x, c.y, false);
            drag = null;
          }
          lifted = pressTarget;
          releasePress();
        },
        onCancel(c) {
          if (drag) {
            drag.end(c.x, c.y, true);
            drag = null;
          }
          releasePress();
          if (pan) {
            pan.end(0, 0, true);
            pan = null;
          }
          if (scrollTarget) {
            scrollTarget.scroller.endDrag(0);
            scrollTarget = null;
          }
        }
      });
      onCleanup(() => handle.dispose());
    }
    let text = null;
    const stopText = onTextEvent((event) => text ? text.event(event) : false);
    onCleanup(() => {
      stopText();
      if (text)
        getOps().textSession?.(false);
    });
    let relanding = false;
    root.afterLayout.add(() => {
      if (!relanding)
        return;
      relanding = false;
      if (visible && focused === null)
        move("down");
    });
    root.onForget = (instance) => {
      if (text && instance === text.owner)
        api.setTextTarget(null);
      if (instance === focused) {
        focused = null;
        relanding = visible;
      }
      if (instance === hovered)
        hovered = null;
      if (instance === pressTarget)
        pressTarget = null;
      if (instance === lifted)
        lifted = null;
      if (instance.scrollTarget() === scrollTarget)
        scrollTarget = null;
      if (instance === pressedByButton)
        pressedByButton = null;
      if (instance === api.trap)
        api.trap = null;
    };
    const api = {
      focused: () => focused,
      focus: (instance, show = visible) => setFocus(instance, show),
      focusVisible: () => visible,
      byPad: () => pad,
      hover,
      onButton(handler) {
        handlers.push(handler);
        return () => {
          const at = handlers.lastIndexOf(handler);
          if (at >= 0)
            handlers.splice(at, 1);
        };
      },
      onLift: null,
      onConfirm: null,
      textTarget: () => text,
      setTextTarget(target) {
        if (target === text)
          return;
        const previous = text;
        text = target;
        previous?.blur();
        if (previous === null !== (target === null))
          getOps().textSession?.(target !== null);
      },
      frame,
      move,
      trap: null
    };
    return api;
  }

  // ../../framework/src/font-coverage.ts
  function createBakedFontCoverage() {
    const slots = new Map;
    return (scalar, slot) => {
      let coverage = slots.get(slot);
      if (!coverage) {
        coverage = new Set;
        const key = `ui:font.${slot}`;
        if (entries(key).includes(key)) {
          const header = new DataView(get(key, 0, FONT_HEADER_SIZE).buffer);
          const version = header.getUint16(4, true), count = header.getUint16(6, true);
          if (header.getUint32(0, true) === FONT_MAGIC && (version === 2 || version === 3) && header.getUint8(12) === slot) {
            const cmap = new DataView(get(key, FONT_HEADER_SIZE, FONT_HEADER_SIZE + count * FONT_CMAP_ENTRY_SIZE).buffer);
            for (let i = 0;i < count; i++) {
              const offset = i * FONT_CMAP_ENTRY_SIZE;
              if (cmap.getUint16(offset + 4, true) !== 0)
                coverage.add(cmap.getUint32(offset, true));
            }
          }
        }
        slots.set(slot, coverage);
      }
      return coverage.has(scalar.codePointAt(0));
    };
  }

  // ../../framework/src/pocketui/core/glyphfont.ts
  var ASCII = /^[\x00-\x7f]*$/;
  var needsRuntime = (text) => !ASCII.test(text);
  function splitRuns(text) {
    if (ASCII.test(text))
      return text.length > 0 ? [{
        text,
        runtime: false
      }] : [];
    const runs = [];
    let from = 0;
    let runtime = false;
    const cut = (to, next) => {
      if (next === runtime)
        return;
      if (to > from)
        runs.push({
          text: text.slice(from, to),
          runtime
        });
      from = to;
      runtime = next;
    };
    const end = text.length;
    let at = 0;
    while (at < end) {
      const c = text.charCodeAt(at);
      if (c === 32 || c === 10 || c === 9) {
        cut(at, false);
        at++;
      } else if (c >= 11904) {
        cut(at, true);
        at += c >= 55296 && c <= 56319 && at + 1 < end ? 2 : 1;
      } else {
        let stop = at;
        let outside = false;
        while (stop < end) {
          const n = text.charCodeAt(stop);
          if (n === 32 || n === 10 || n === 9 || n >= 11904)
            break;
          if (n >= 128)
            outside = true;
          stop++;
        }
        cut(at, outside);
        at = stop;
      }
    }
    if (end > from)
      runs.push({
        text: text.slice(from, end),
        runtime
      });
    return runs;
  }
  var ASCII_CODEPOINTS = Array.from({
    length: 127 - 32
  }, (_, index) => 32 + index);

  // ../../framework/src/pocketui/core/text.ts
  var CLOSING = new Set([44, 46, 33, 63, 58, 59, 41, 93, 125, 12289, 12290, 65292, 65294, 65281, 65311, 65306, 65307, 65289, 12299, 12301, 12303, 12305, 12309, 8221, 8217, 8230, 65373, 12297]);
  function isWide(cp) {
    return cp >= 11904;
  }
  function isSpace(c) {
    return c === 32 || c === 9 || c === 160 || c === 12288;
  }
  function tokenize(text, from, to, out) {
    let at = from;
    while (at < to) {
      const c = text.charCodeAt(at);
      if (isSpace(c)) {
        let end = at + 1;
        while (end < to && isSpace(text.charCodeAt(end)))
          end++;
        out.push({
          start: at,
          end,
          kind: 1
        });
        at = end;
        continue;
      }
      const high = c >= 55296 && c <= 56319 && at + 1 < to;
      const cp = high ? (c - 55296) * 1024 + (text.charCodeAt(at + 1) - 56320) + 65536 : c;
      if (isWide(cp)) {
        out.push({
          start: at,
          end: at + (high ? 2 : 1),
          kind: 2
        });
        at += high ? 2 : 1;
        continue;
      }
      let end = at + 1;
      while (end < to) {
        const n = text.charCodeAt(end);
        if (isSpace(n) || n >= 11904 || n >= 55296 && n <= 56319)
          break;
        end++;
      }
      out.push({
        start: at,
        end,
        kind: 0
      });
      at = end;
    }
  }
  function fitPrefix(text, from, to, width, measure) {
    let lo = from + 1;
    let hi = to;
    while (lo < hi) {
      const mid = lo + hi + 1 >> 1;
      if (measure(text.slice(from, mid)) <= width)
        lo = mid;
      else
        hi = mid - 1;
    }
    const c = text.charCodeAt(lo - 1);
    if (c >= 55296 && c <= 56319 && lo < to)
      lo++;
    return lo;
  }
  function wrapText(text, maxWidth, measure, options = {}) {
    const maxLines = options.maxLines ?? Infinity;
    const lines = [];
    const tokens = [];
    let cut = false;
    let para = 0;
    while (para <= text.length && !cut) {
      let stop = text.indexOf(`
`, para);
      if (stop < 0)
        stop = text.length;
      if (maxWidth === Infinity) {
        lines.push({
          text: text.slice(para, stop),
          width: measure(text.slice(para, stop)),
          start: para,
          end: stop
        });
      } else {
        tokens.length = 0;
        tokenize(text, para, stop, tokens);
        let lineStart = para;
        let lineEnd = para;
        let width = 0;
        let pending = 0;
        const flush = (nextStart) => {
          lines.push({
            text: text.slice(lineStart, lineEnd),
            width,
            start: lineStart,
            end: lineEnd
          });
          lineStart = nextStart;
          lineEnd = nextStart;
          width = 0;
          pending = 0;
        };
        for (let i = 0;i < tokens.length; i++) {
          const token = tokens[i];
          if (token.kind === 1) {
            if (lineEnd === lineStart && lines.length > 0 && lineStart !== para) {
              lineStart = token.end;
              lineEnd = token.end;
            } else
              pending += measure(text.slice(token.start, token.end));
            continue;
          }
          let piece = text.slice(token.start, token.end);
          let w = measure(piece);
          const first = lineEnd === lineStart;
          const hangs = token.kind !== 0 ? CLOSING.has(piece.codePointAt(0)) : false;
          if (!first && width + pending + w > maxWidth && !hangs) {
            flush(token.start);
            if (lines.length >= maxLines) {
              cut = true;
              break;
            }
          }
          let from = token.start;
          while (w > maxWidth && token.end - from > 1) {
            const at = fitPrefix(text, from, token.end, maxWidth, measure);
            if (at >= token.end)
              break;
            lineStart = from;
            lineEnd = at;
            width = measure(text.slice(from, at));
            flush(at);
            if (lines.length >= maxLines) {
              cut = true;
              break;
            }
            from = at;
            piece = text.slice(from, token.end);
            w = measure(piece);
          }
          if (cut)
            break;
          if (lineEnd === lineStart) {
            lineStart = from;
            width = w;
          } else
            width += pending + w;
          pending = 0;
          lineEnd = token.end;
        }
        if (!cut) {
          if (lineEnd > lineStart || tokens.length === 0 || lines.length === 0 || lineStart === para)
            flush(stop);
          if (lines.length > maxLines) {
            lines.length = maxLines;
            cut = true;
          } else if (lines.length === maxLines && stop < text.length)
            cut = true;
        }
      }
      if (lines.length >= maxLines && stop < text.length)
        cut = true;
      para = stop + 1;
    }
    if (lines.length > maxLines) {
      lines.length = maxLines;
      cut = true;
    }
    if (cut && options.ellipsis && lines.length > 0) {
      const last = lines[lines.length - 1];
      let rest = text.indexOf(`
`, last.start);
      if (rest < 0)
        rest = text.length;
      const fitted = ellipsize(text.slice(last.start, rest), maxWidth, measure, options.ellipsis, true);
      lines[lines.length - 1] = {
        text: fitted,
        width: measure(fitted),
        start: last.start,
        end: last.end
      };
    }
    return lines;
  }
  function ellipsize(text, maxWidth, measure, ellipsis = "...", force = false) {
    const flat = text.indexOf(`
`) < 0 ? text : text.replace(/\n/g, " ");
    if (!force && measure(flat) <= maxWidth)
      return flat;
    const room = maxWidth - measure(ellipsis);
    if (room <= 0)
      return ellipsis;
    let end = flat.length;
    if (measure(flat) > room)
      end = fitPrefix(flat, 0, flat.length, room, measure);
    if (end === 1 && measure(flat.slice(0, 1)) > room)
      end = 0;
    let cutAt = end;
    while (cutAt > 0 && isSpace(flat.charCodeAt(cutAt - 1)))
      cutAt--;
    return flat.slice(0, cutAt) + ellipsis;
  }
  function cachedMeasure(measure, limit = 4096) {
    let cache = new Map;
    return (text) => {
      if (text.length === 0)
        return 0;
      let width = cache.get(text);
      if (width === undefined) {
        width = measure(text);
        if (cache.size >= limit)
          cache = new Map;
        cache.set(text, width);
      }
      return width;
    };
  }

  // ../../framework/src/pocketui/core/rich.ts
  var CLOSING2 = new Set([44, 46, 33, 63, 58, 59, 41, 93, 125, 12289, 12290, 65292, 65294, 65281, 65311, 65306, 65307, 65289, 12299, 12301, 12303, 12305, 8221, 8217, 8230]);
  var isSpace2 = (c) => c === 32 || c === 9 || c === 160 || c === 12288;
  function pieces(spans, measure) {
    const out = [];
    for (let s = 0;s < spans.length; s++) {
      const {
        text,
        style
      } = spans[s];
      if (spans[s].atomic) {
        if (text.length > 0)
          out.push({
            span: s,
            start: 0,
            end: text.length,
            style,
            kind: 4,
            width: measure(text, style)
          });
        continue;
      }
      let at = 0;
      const to = text.length;
      while (at < to) {
        const c = text.charCodeAt(at);
        let end = at + 1;
        let kind = 0;
        if (c === 10)
          kind = 3;
        else if (isSpace2(c)) {
          kind = 1;
          while (end < to && isSpace2(text.charCodeAt(end)))
            end++;
        } else {
          const high = c >= 55296 && c <= 56319 && at + 1 < to;
          const cp = high ? (c - 55296) * 1024 + (text.charCodeAt(at + 1) - 56320) + 65536 : c;
          if (isWide(cp)) {
            kind = 2;
            if (high)
              end = at + 2;
          } else {
            while (end < to) {
              const n = text.charCodeAt(end);
              if (n === 10 || isSpace2(n) || n >= 11904 || n >= 55296 && n <= 56319)
                break;
              end++;
            }
          }
        }
        out.push({
          span: s,
          start: at,
          end,
          style,
          kind,
          width: kind === 3 ? 0 : measure(text.slice(at, end), style)
        });
        at = end;
      }
    }
    return out;
  }
  function breakable(spans, before, after) {
    if (before.kind === 1 || before.kind === 3)
      return true;
    if (after.kind === 1 || after.kind === 3)
      return true;
    const first = spans[after.span].text.codePointAt(after.start);
    if (CLOSING2.has(first))
      return false;
    return before.kind === 2 || after.kind === 2 || before.kind === 4 || after.kind === 4;
  }
  function layoutRich(spans, maxWidth, measure, maxLines = Infinity) {
    const all = pieces(spans, measure);
    const lines = [];
    let line = [];
    let x = 0;
    let inked = 0;
    const push = (piece, start = piece.start, end = piece.end, width = piece.width) => {
      const last = line[line.length - 1];
      if (last && last.span === piece.span && last.style === piece.style && last.end === start && piece.kind !== 4 && !spans[piece.span].atomic) {
        last.text += spans[piece.span].text.slice(start, end);
        last.end = end;
        last.width += width;
      } else
        line.push({
          text: spans[piece.span].text.slice(start, end),
          style: piece.style,
          x,
          width,
          span: piece.span,
          start,
          end
        });
      x += width;
      if (piece.kind !== 1)
        inked = x;
    };
    const flush = () => {
      while (line.length > 0) {
        const last = line[line.length - 1];
        const text = last.text.replace(/[ \t 　]+$/, "");
        if (text.length === last.text.length)
          break;
        if (text.length === 0)
          line.pop();
        else {
          last.width = measure(text, last.style);
          last.end -= last.text.length - text.length;
          last.text = text;
          break;
        }
      }
      lines.push({
        segments: line,
        width: line.length > 0 ? line[line.length - 1].x + line[line.length - 1].width : 0
      });
      line = [];
      x = 0;
      inked = 0;
    };
    let i = 0;
    while (i < all.length && lines.length < maxLines) {
      const piece = all[i];
      if (piece.kind === 3) {
        flush();
        i++;
        continue;
      }
      if (piece.kind === 1) {
        if (!(line.length === 0 && lines.length > 0 && i > 0 && all[i - 1].kind !== 3))
          push(piece);
        i++;
        continue;
      }
      let end = i + 1;
      let width = piece.width;
      while (end < all.length && !breakable(spans, all[end - 1], all[end])) {
        width += all[end].width;
        end++;
      }
      if (line.length > 0 && inked > 0 && x + width > maxWidth) {
        flush();
        if (lines.length >= maxLines)
          break;
      }
      if (width <= maxWidth || maxWidth === Infinity) {
        for (let k = i;k < end; k++)
          push(all[k]);
      } else {
        for (let k = i;k < end; k++) {
          const part = all[k];
          const text = spans[part.span].text;
          let from = part.start;
          while (from < part.end) {
            let to = part.end;
            let w = measure(text.slice(from, to), part.style);
            if (x + w > maxWidth && part.kind !== 4) {
              let lo = from;
              let hi = part.end;
              while (lo < hi) {
                const mid = lo + hi + 1 >> 1;
                if (x + measure(text.slice(from, mid), part.style) <= maxWidth)
                  lo = mid;
                else
                  hi = mid - 1;
              }
              const c = text.charCodeAt(lo - 1);
              if (lo > from && c >= 55296 && c <= 56319)
                lo--;
              if (lo === from) {
                if (line.length > 0) {
                  flush();
                  if (lines.length >= maxLines)
                    break;
                  continue;
                }
                lo = from + 1;
              }
              to = lo;
              w = measure(text.slice(from, to), part.style);
            } else if (x + w > maxWidth && line.length > 0) {
              flush();
              if (lines.length >= maxLines)
                break;
              continue;
            }
            push(part, from, to, w);
            from = to;
            if (from < part.end) {
              flush();
              if (lines.length >= maxLines)
                break;
            }
          }
          if (lines.length >= maxLines)
            break;
        }
      }
      i = end;
    }
    if (lines.length < maxLines && (line.length > 0 || lines.length === 0 || all.length > 0 && all[all.length - 1].kind === 3))
      flush();
    return lines;
  }
  function clampRich(lines, maxLines, maxWidth, measure, style, ellipsis = "...") {
    if (lines.length <= maxLines)
      return lines;
    const kept = lines.slice(0, maxLines);
    const last = kept[maxLines - 1];
    if (!last)
      return kept;
    const segments = last.segments.map((segment) => ({
      ...segment
    }));
    const mark = measure(ellipsis, style);
    const room = maxWidth === Infinity ? Infinity : maxWidth - mark;
    let width = segments.length > 0 ? segments[segments.length - 1].x + segments[segments.length - 1].width : 0;
    while (segments.length > 0 && width > room) {
      const tail = segments[segments.length - 1];
      let cut = tail.text.length - 1;
      const c = tail.text.charCodeAt(cut);
      if (cut > 0 && c >= 56320 && c <= 57343)
        cut--;
      if (cut <= 0)
        segments.pop();
      else {
        tail.text = tail.text.slice(0, cut).replace(/[ \t]+$/, "");
        tail.end = tail.start + tail.text.length;
        tail.width = measure(tail.text, tail.style);
        if (tail.text.length === 0)
          segments.pop();
      }
      const end = segments[segments.length - 1];
      width = end ? end.x + end.width : 0;
    }
    const end = segments[segments.length - 1];
    if (end && end.style === style) {
      end.text += ellipsis;
      end.width += mark;
    } else
      segments.push({
        text: ellipsis,
        style,
        x: width,
        width: mark,
        span: end ? end.span : 0,
        start: end ? end.end : 0,
        end: end ? end.end : 0
      });
    kept[maxLines - 1] = {
      segments,
      width: width + mark
    };
    return kept;
  }

  // ../../framework/src/pocketui/ui/textview.ts
  var textCounters = {
    layouts: 0,
    relayouts: 0
  };
  var source = null;
  var measures = new Map;
  function measureIn(slot) {
    const own = source?.measure(slot);
    if (own)
      return own;
    let measure = measures.get(slot);
    if (!measure) {
      measure = cachedMeasure((text) => getOps().measureText(text, slot));
      measures.set(slot, measure);
    }
    return measure;
  }
  var resolver = null;
  var plainSpaces = (value) => /[\t\u00a0\u200b-\u200d\u2060\ufe00-\ufe0f\ufeff]/.test(value) ? value.replace(/[\u200b-\u200d\u2060\ufe00-\ufe0f\ufeff]/g, "").replace(/\u00a0/g, " ").replace(/\t/g, "  ") : value;
  function plainPunctuation(value) {
    return value.replace(/[\u2018\u2019\u201a\u2032]/g, "'").replace(/[\u201c\u201d\u201e\u2033]/g, '"').replace(/[\u2013\u2014\u2015\u2212]/g, "-").replace(/\u2026/g, "...");
  }
  function faceRevision() {
    return source ? source.revision() + source.epoch() : resolver ? resolver.revision() : 0;
  }
  var coverage = null;
  function baked(text, face) {
    if (!needsRuntime(text))
      return true;
    try {
      coverage ??= createBakedFontCoverage();
      for (const scalar of text)
        if (scalar !== `
` && !coverage(scalar, face.slot))
          return false;
      return true;
    } catch {
      return false;
    }
  }
  var placeheld = (text) => text.replace(/[^\x20-\x7e\n]/g, "·").replace(/\u00b7+/g, (run) => run.length > 3 ? "···" : run);
  function runtimeFace(face) {
    const made = source?.face(face.bold === true);
    if (!made)
      return null;
    return made.line >= face.line ? made : {
      ...made,
      line: face.line
    };
  }
  function resolveFace(text, face, exact = false) {
    if (baked(text, face))
      return {
        face,
        text: exact ? text : plainSpaces(text),
        pending: false
      };
    const spaced = exact ? text : plainSpaces(text);
    const plain = plainPunctuation(spaced);
    if (!exact && baked(plain, face))
      return {
        face,
        text: plain,
        pending: false
      };
    if (source) {
      source.epoch();
      const made = runtimeFace(face);
      if (!made)
        return {
          face,
          text: placeheld(plain),
          pending: false
        };
      return {
        face: made,
        text: spaced,
        pending: !source.want(spaced, face.bold === true)
      };
    }
    if (resolver) {
      resolver.revision();
      return resolver.resolve(plain, face);
    }
    return {
      face,
      text: plain.replace(/[^\x00-\x7f]/g, "?"),
      pending: false
    };
  }
  function resolveRuns(text, face) {
    if (baked(text, face)) {
      const spaced = plainSpaces(text);
      return {
        runs: spaced.length > 0 ? [{
          text: spaced,
          face
        }] : [],
        line: face.line,
        pending: false
      };
    }
    const spaced = plainSpaces(text);
    const plain = plainPunctuation(spaced);
    if (baked(plain, face))
      return {
        runs: [{
          text: plain,
          face
        }],
        line: face.line,
        pending: false
      };
    if (!source) {
      const whole = resolveFace(text, face);
      return {
        runs: [{
          text: whole.text,
          face: whole.face
        }],
        line: Math.max(face.line, whole.face.line),
        pending: whole.pending
      };
    }
    source.epoch();
    const made = runtimeFace(face);
    if (!made)
      return {
        runs: [{
          text: placeheld(plain),
          face
        }],
        line: face.line,
        pending: false
      };
    const bold = face.bold === true;
    const runs = [];
    let pending = false;
    let drawn = false;
    for (const run of splitRuns(spaced)) {
      let value = run.text;
      let runtime = run.runtime;
      if (runtime) {
        const folded = plainPunctuation(value);
        if (!needsRuntime(folded)) {
          value = folded;
          runtime = false;
        }
      }
      if (runtime) {
        drawn = true;
        if (!source.want(value, bold))
          pending = true;
      }
      const last = runs[runs.length - 1];
      const use = runtime ? made : face;
      if (last && last.face === use)
        last.text += value;
      else
        runs.push({
          text: value,
          face: use
        });
    }
    return {
      runs,
      line: drawn ? Math.max(face.line, made.line) : face.line,
      pending
    };
  }
  function textOf(value) {
    if (value == null || value === false || value === true)
      return "";
    if (typeof value === "function")
      return textOf(value());
    if (Array.isArray(value)) {
      let out = "";
      for (const item of value)
        out += textOf(item);
      return out;
    }
    return String(value);
  }
  var ALIGN = {
    left: 0,
    center: 1,
    right: 2
  };
  function sameRows(a, b) {
    if (a.length !== b.length)
      return false;
    for (let r = 0;r < a.length; r++) {
      const left = a[r];
      const right = b[r];
      if (left.width !== right.width || left.pieces.length !== right.pieces.length)
        return false;
      for (let p = 0;p < left.pieces.length; p++) {
        const one = left.pieces[p];
        const other = right.pieces[p];
        if (one.text !== other.text || one.x !== other.x || one.run !== other.run)
          return false;
      }
    }
    return true;
  }

  class TextInstance extends Instance {
    text = "";
    shape = "";
    runs = [];
    base = FACES.body;
    line = 17;
    maxLines = Infinity;
    laid = null;
    cells = [];
    color = "";
    align = 0;
    pending = false;
    waited = false;
    constructor(textProps, parent, root) {
      super(textProps, parent, root, source ? "view" : "text");
      this.textProps = textProps;
      this.flat = source === null;
      if (this.flat) {
        const run = createTextNode("");
        insertNode(this.node, run);
        this.cells.push({
          node: this.node,
          run,
          text: "",
          style: {}
        });
      }
      createRenderEffect(() => {
        const props = this.textProps;
        const value = props.value !== undefined ? String(props.value) : textOf(props.children);
        const role = props.role ?? this.roleFor();
        const base = typeof role === "string" ? this.root.theme.face[role] : role;
        const maxLines = props.lines ?? Infinity;
        let resolved;
        if (this.flat) {
          const whole = resolveFace(value, base);
          resolved = {
            runs: [{
              text: whole.text,
              face: whole.face
            }],
            line: whole.face.line,
            pending: whole.pending
          };
        } else
          resolved = resolveRuns(value, base);
        this.text = value;
        let shape = `${maxLines}|${base.slot}/${base.line}|${resolved.line}`;
        for (const run of resolved.runs)
          shape += `\x01${run.face.slot}\x02${run.text}`;
        const key = resolved.pending ? `${faceRevision()}|${shape}` : shape;
        if (key === this.key)
          return;
        const arrival = this.pending && shape === this.shape;
        const before = this.laid;
        this.waited = arrival;
        this.pending = resolved.pending;
        this.key = key;
        this.shape = shape;
        this.runs = resolved.runs;
        this.base = base;
        this.line = resolved.line;
        this.maxLines = maxLines;
        this.laid = null;
        if (this.flat)
          setProp(this.node, "style", {
            fontSlot: resolved.runs[0].face.slot,
            lineHeight: resolved.line
          });
        if (arrival && before && this.placed && sameRows(before.rows, this.layout(before.width)))
          return;
        this.invalidate();
      });
      createRenderEffect(() => {
        const props = this.textProps;
        this.color = props.color ?? this.inkFor(props.tone);
        this.align = ALIGN[props.align ?? "left"];
        if (this.flat)
          setProp(this.node, "style", {
            textColor: this.color,
            textAlign: this.align
          });
        else if (this.placed)
          this.arrange(this.w);
      });
    }
    layout(width) {
      const laid = this.laid;
      if (laid && laid.width === width)
        return laid.rows;
      textCounters.layouts++;
      if (this.waited) {
        textCounters.relayouts++;
        this.waited = false;
      }
      const runs = this.runs;
      let rows;
      if (runs.length <= 1) {
        const face = runs[0]?.face ?? this.base;
        const measure = measureIn(face.slot);
        const drawn = runs[0]?.text ?? "";
        if (this.maxLines === 1 && width !== Infinity) {
          const text = ellipsize(drawn, width, measure);
          const w = measure(text);
          rows = [{
            pieces: [{
              text,
              run: 0,
              x: 0,
              width: w
            }],
            width: w
          }];
        } else
          rows = wrapText(drawn, width, measure, {
            maxLines: this.maxLines,
            ellipsis: "..."
          }).map((line) => ({
            pieces: [{
              text: line.text,
              run: 0,
              x: 0,
              width: line.width
            }],
            width: line.width
          }));
      } else {
        const faces = runs.map((run) => run.face);
        const mark = faces.length;
        faces.push(this.base);
        const measure = (text, style) => measureIn(faces[style].slot)(text);
        const spans = runs.map((run, index) => ({
          text: run.text,
          style: index
        }));
        let lines = layoutRich(spans, width, measure, this.maxLines === Infinity ? Infinity : this.maxLines + 1);
        if (lines.length > this.maxLines)
          lines = clampRich(lines, this.maxLines, width, measure, mark);
        rows = lines.map((line) => ({
          pieces: line.segments.map((segment) => ({
            text: segment.text,
            run: segment.style,
            x: segment.x,
            width: segment.width
          })),
          width: line.width
        }));
      }
      this.laid = {
        width,
        rows
      };
      return rows;
    }
    measureContent(maxW, _maxH) {
      const pad = this.pad;
      const inner = maxW === Infinity ? Infinity : Math.max(0, maxW - pad.l - pad.r);
      const rows = this.layout(inner);
      let width = 0;
      for (const row of rows)
        if (row.width > width)
          width = row.width;
      return {
        w: Math.ceil(width) + pad.l + pad.r,
        h: rows.length * this.line + pad.t + pad.b
      };
    }
    put(index, text, style) {
      let cell = this.cells[index];
      if (!cell) {
        const node = createElement2("text");
        const run = createTextNode("");
        insertNode(node, run);
        insertNode(this.node, node, null);
        cell = {
          node,
          run,
          text: "",
          style: {}
        };
        this.cells[index] = cell;
      }
      if (cell.text !== text) {
        replaceText(cell.run, text);
        cell.text = text;
      }
      setProp(cell.node, "style", style, cell.style);
      cell.style = style;
    }
    arrange(w, _h) {
      const pad = this.pad;
      const inner = Math.max(0, w - pad.l - pad.r);
      const rows = this.layout(inner);
      const line = this.line;
      if (this.flat || this.runs.length <= 1) {
        let joined = "";
        for (let i = 0;i < rows.length; i++)
          joined += i === 0 ? rows[i].pieces[0].text : `
${rows[i].pieces[0].text}`;
        if (this.flat) {
          const cell = this.cells[0];
          if (cell.text !== joined) {
            replaceText(cell.run, joined);
            cell.text = joined;
          }
          setProp(this.node, "style", {
            paddingT: pad.t,
            paddingL: pad.l,
            paddingR: pad.r,
            paddingB: pad.b
          });
          return;
        }
        const face = this.runs[0]?.face ?? this.base;
        this.put(0, joined, {
          posType: 1,
          insetL: pad.l,
          insetT: pad.t,
          width: inner,
          fontSlot: face.slot,
          lineHeight: line,
          textColor: this.color,
          textAlign: this.align
        });
        this.trim(1);
        return;
      }
      const faces = this.runs.map((run) => run.face);
      let used = 0;
      for (let r = 0;r < rows.length; r++) {
        const row = rows[r];
        const shift = this.align === 0 ? 0 : Math.max(0, inner - row.width) * (this.align === 1 ? 0.5 : 1);
        for (const piece of row.pieces) {
          const face = faces[piece.run] ?? this.base;
          this.put(used++, piece.text, {
            posType: 1,
            insetL: Math.round(pad.l + shift + piece.x),
            insetT: pad.t + r * line + Math.floor((line - face.line) / 2),
            fontSlot: face.slot,
            lineHeight: face.line,
            textColor: this.color,
            textAlign: 0
          });
        }
      }
      this.trim(used);
    }
    trim(used) {
      for (let i = this.cells.length - 1;i >= used; i--) {
        detachNode(this.node, this.cells[i].node);
        this.cells.pop();
      }
    }
    source() {
      return this.text;
    }
    blocksHit() {
      return this.interactive;
    }
  }
  var TEXT = (props, parent, root) => new TextInstance(props, parent, root);

  // ../../framework/src/pocketui/ui/transfer.ts
  var within = (ancestor, instance) => {
    for (let at = instance;at; at = at.parent)
      if (at === ancestor)
        return true;
    return false;
  };
  function createTransferCenter(ui, owner = getOwner()) {
    const [carrying, setCarrying] = createSignal(null);
    const [over, setOver] = createSignal(null);
    const sources = [];
    const targets = [];
    let chip = null;
    let stopButtons = null;
    const targetAt = (x, y, item) => {
      for (let i = targets.length - 1;i >= 0; i--) {
        const target = targets[i];
        const instance = target.within();
        if (!instance?.placed || !target.accepts(item))
          continue;
        const frame = instance.frame();
        if (x >= frame.x && y >= frame.y && x < frame.x + frame.w && y < frame.y + frame.h)
          return target;
      }
      return null;
    };
    const showChip = (item, x, y) => {
      chip = ui.root.addLayer(element(ZSTACK, {
        children: element(HSTACK, {
          anchor: "topLeading",
          part: "drag",
          maxWidth: 220,
          children: element(TEXT, {
            value: item.label,
            lines: 1
          })
        })
      }), owner);
      moveChip(x, y);
    };
    const moveChip = (x, y) => {
      const node = chip?.instance.kids()[0]?.node;
      if (!node)
        return;
      jump(node, "translateX", Math.round(x + 6));
      jump(node, "translateY", Math.round(y - 30));
    };
    const hideChip = (dropped) => {
      const held = chip;
      chip = null;
      if (!held)
        return;
      const node = held.instance.kids()[0]?.node;
      if (node && ui.idioms().transition !== "cut") {
        animate(node, "opacity", 0, {
          dur: dropped ? 90 : 160
        });
        if (dropped)
          animate(node, "scale", 0.8, {
            dur: 90
          });
        let frames = 12;
        const wait = () => {
          if (--frames > 0)
            return;
          ui.root.frameHooks.delete(wait);
          held.remove();
        };
        ui.root.frameHooks.add(wait);
      } else
        held.remove();
    };
    const finish = (target) => {
      const item = carrying();
      stopButtons?.();
      stopButtons = null;
      setCarrying(null);
      setOver(null);
      hideChip(target !== null);
      if (item && target)
        target.drop(item);
    };
    ui.input.onLift = (pressed, x, y) => {
      if (ui.idioms().transfer !== "drag")
        return null;
      const source = sources.find((entry) => {
        const instance = entry.instance();
        return instance ? within(instance, pressed) : false;
      });
      const item = source?.item();
      if (!item)
        return null;
      setCarrying(item);
      showChip(item, x, y);
      return {
        source: pressed,
        move(mx, my) {
          moveChip(mx, my);
          const target = targetAt(mx, my, item);
          if (target !== over())
            setOver(target);
        },
        end(ex, ey, cancelled) {
          finish(cancelled ? null : targetAt(ex, ey, item));
        }
      };
    };
    const center = {
      carrying,
      over,
      source(instance, item) {
        const entry = {
          instance,
          item
        };
        sources.push(entry);
        return () => {
          const at = sources.indexOf(entry);
          if (at >= 0)
            sources.splice(at, 1);
        };
      },
      target(target) {
        targets.push(target);
        return () => {
          const at = targets.indexOf(target);
          if (at >= 0)
            targets.splice(at, 1);
          if (over() === target)
            setOver(null);
        };
      },
      carry(item) {
        if (carrying())
          finish(null);
        setCarrying(item);
        stopButtons = ui.input.onButton((button) => {
          if (button & BTN.CROSS) {
            finish(null);
            return true;
          }
          return false;
        });
        ui.input.onConfirm = (focused) => {
          const target = targets.find((entry) => {
            const instance = entry.within();
            return instance ? within(instance, focused) && entry.accepts(item) : false;
          });
          if (!target)
            return false;
          ui.input.onConfirm = null;
          finish(target);
          return true;
        };
        const stop = stopButtons;
        stopButtons = () => {
          stop();
          ui.input.onConfirm = null;
        };
      },
      cancel: () => finish(null)
    };
    if (getOwner())
      onCleanup(() => finish(null));
    return center;
  }

  // ../../framework/src/pocketui/core/glyphs.ts
  var NO_GLYPH = {
    w: 0,
    h: 0,
    shapes: []
  };
  function stroke(cx, cy, len, t, rot = 0) {
    return {
      x: cx - len / 2,
      y: cy - t / 2,
      w: len,
      h: t,
      rot,
      r: t / 2
    };
  }
  function bitmap(rows, cell = 1, color) {
    const shapes = [];
    let width = 0;
    for (let y = 0;y < rows.length; y++) {
      const row = rows[y];
      if (row.length > width)
        width = row.length;
      let x = 0;
      while (x < row.length) {
        if (row[x] !== "#") {
          x++;
          continue;
        }
        let end = x;
        while (end < row.length && row[end] === "#")
          end++;
        shapes.push({
          x: x * cell,
          y: y * cell,
          w: (end - x) * cell,
          h: cell,
          color
        });
        x = end;
      }
    }
    return {
      w: width * cell,
      h: rows.length * cell,
      shapes
    };
  }
  function stockGlyph(name, s) {
    const t = Math.max(1.5, s * 0.15);
    const arm = s * 0.5;
    const shapes = [];
    switch (name) {
      case "close":
        shapes.push(stroke(s / 2, s / 2, s * 1.05, t, 45), stroke(s / 2, s / 2, s * 1.05, t, -45));
        break;
      case "back":
      case "left":
        shapes.push(stroke(s * 0.47, s * 0.33, arm, t, -45), stroke(s * 0.47, s * 0.67, arm, t, 45));
        break;
      case "forward":
      case "right":
      case "disclosure":
        shapes.push(stroke(s * 0.53, s * 0.33, arm, t, 45), stroke(s * 0.53, s * 0.67, arm, t, -45));
        break;
      case "up":
        shapes.push(stroke(s * 0.33, s * 0.5, arm, t, -45), stroke(s * 0.67, s * 0.5, arm, t, 45));
        break;
      case "down":
        shapes.push(stroke(s * 0.33, s * 0.5, arm, t, 45), stroke(s * 0.67, s * 0.5, arm, t, -45));
        break;
      case "check":
        shapes.push(stroke(s * 0.28, s * 0.66, s * 0.4, t, 45), stroke(s * 0.63, s * 0.5, s * 0.78, t, -51));
        break;
      case "dot":
        shapes.push({
          x: s * 0.25,
          y: s * 0.25,
          w: s * 0.5,
          h: s * 0.5,
          r: s * 0.25
        });
        break;
      case "more": {
        const d = Math.max(2, s * 0.22);
        for (let i = 0;i < 3; i++)
          shapes.push({
            x: s * (0.5 + (i - 1) * 0.36) - d / 2,
            y: s / 2 - d / 2,
            w: d,
            h: d,
            r: d / 2
          });
        break;
      }
      case "menu":
        for (let i = 0;i < 3; i++)
          shapes.push({
            x: s * 0.1,
            y: s * (0.22 + i * 0.28) - t / 2,
            w: s * 0.8,
            h: t,
            r: t / 2
          });
        break;
      case "minimize":
        shapes.push({
          x: s * 0.15,
          y: s * 0.72,
          w: s * 0.7,
          h: t
        });
        break;
      case "zoom":
        shapes.push({
          x: s * 0.12,
          y: s * 0.12,
          w: s * 0.76,
          h: s * 0.76,
          ring: t * 0.8
        });
        break;
      case "plus":
        shapes.push(stroke(s / 2, s / 2, s * 0.84, t, 0), stroke(s / 2, s / 2, s * 0.84, t, 90));
        break;
      case "updown": {
        const half = s * 0.27;
        shapes.push({
          x: s / 2 - half,
          y: s * 0.08,
          w: half * 2,
          h: s * 0.3,
          tri: [s / 2, s * 0.08, s / 2 + half, s * 0.38, s / 2 - half, s * 0.38]
        });
        shapes.push({
          x: s / 2 - half,
          y: s * 0.62,
          w: half * 2,
          h: s * 0.3,
          tri: [s / 2 - half, s * 0.62, s / 2 + half, s * 0.62, s / 2, s * 0.92]
        });
        break;
      }
      case "grip":
        for (let i = 0;i < 3; i++)
          shapes.push({
            x: s * 0.2,
            y: s * (0.25 + i * 0.25) - 0.5,
            w: s * 0.6,
            h: 1
          });
        break;
    }
    return {
      w: s,
      h: s,
      shapes
    };
  }

  // ../../framework/src/pocketui/themes/aqua.ts
  var WINDOW = "#ececec";
  var WHITE = "#ffffff";
  var BLUE = "#3875d7";
  var c = {
    canvas: WINDOW,
    surface: WHITE,
    raised: "#f2f2f2",
    selected: BLUE,
    line: "#b8b8b8",
    text: "#000000",
    muted: "#5e5e5e",
    faint: "#8a8a8a",
    accent: "#1558c8",
    accentFill: BLUE,
    onAccent: WHITE,
    good: "#2a8a2a",
    warn: "#b06e00",
    bad: "#c8281c",
    note: "#7a3fb0",
    scrim: "#00000030",
    codeSurface: "#f7f7f7",
    addFill: "#dcf3d8",
    delFill: "#f9dcd9",
    selection: "#b5d5ff",
    caret: "#000000"
  };
  var ON_BLUE = {
    text: WHITE,
    muted: "#dce8f9",
    faint: "#c3d6f2",
    accent: WHITE,
    good: "#d6ffd0",
    warn: "#fff2b8",
    bad: "#ffd6d0",
    note: "#efdcff"
  };
  var CLEAR2 = {
    body: ["#fbfbfb", "#dcdcdc", "#ececec"],
    rim: "#8c8c8c",
    glow: "#ffffffd8"
  };
  var CLEAR_DOWN = {
    body: ["#d9d9d9", "#b9b9b9", "#cdcdcd"],
    rim: "#6f6f6f",
    glow: "#ffffff90"
  };
  var BLUE_GLASS = {
    body: ["#9ccdf8", "#3b8ce6", "#58a8f0"],
    rim: "#2b58a4",
    glow: "#bfeeffd8"
  };
  var BLUE_DOWN = {
    body: ["#78b3ec", "#2670cc", "#408fe0"],
    rim: "#214a8e",
    glow: "#a8dcffb0"
  };
  var GRAPHITE = {
    body: ["#7c7c7c", "#585858", "#6a6a6a"],
    rim: "#3e3e3e",
    glow: "#ffffff48"
  };
  function gel(glass, radius) {
    const side = Math.max(3, Math.round(radius * 0.46));
    const round = Math.max(1, Math.round(radius * 0.45));
    return {
      gradient: glass.body,
      gradientMid: 0.52,
      border: glass.rim,
      radius,
      under: [{
        b: 2,
        l: side,
        r: side,
        hFrac: 0.38,
        radius: round,
        gradient: ["#ffffff00", glass.glow]
      }, {
        t: 2,
        l: side,
        r: side,
        hFrac: 0.4,
        radius: round,
        gradient: ["#fffffff0", "#ffffff30"]
      }]
    };
  }
  var gloss = (radius) => ({
    t: 2,
    l: Math.max(3, Math.round(radius * 0.5)),
    r: Math.max(3, Math.round(radius * 0.5)),
    hFrac: 0.4,
    radius: Math.min(5, radius),
    gradient: ["#ffffffe0", "#ffffff28"]
  });
  var BLUE_GEL = BLUE_GLASS.body;
  var SHEET = ["#ececec", "#d6d6d6", "#bcbcbc"];
  var captionPaint = (s) => ({
    gradient: s.active ? [SHEET[0], SHEET[1]] : ["#f5f5f5", "#e6e6e6"],
    under: [{
      t: 0,
      h: 1,
      fill: "#fafafa"
    }],
    pad: [0, 8],
    text: "body",
    ink: {
      text: s.active ? "#1e1e1e" : "#8a8a8a"
    }
  });
  var LIGHTS = {
    close: ["#ff8f84", "#e2463c", "#b1362e"],
    minimize: ["#ffdc80", "#e9ab3a", "#b98a2c"],
    zoom: ["#a5e58a", "#4dba3a", "#3b962d"]
  };
  var CAPSULE = 11;
  function button(s) {
    if (s.variant === "plain")
      return {
        fill: s.pressed ? "#00000018" : undefined,
        radius: 5,
        pad: [0, 10],
        text: "body",
        ink: {
          text: s.disabled ? "#9c9c9c" : s.tone === "bad" ? c.bad : c.accent
        },
        opacity: 1
      };
    if (s.disabled)
      return {
        ...gel({
          ...CLEAR2,
          rim: "#b4b4b4"
        }, CAPSULE),
        pad: [0, 16],
        text: "body",
        ink: {
          text: "#9c9c9c"
        },
        opacity: 1
      };
    const glass = s.pressed ? BLUE_DOWN : s.variant === "filled" && s.tone !== "bad" ? BLUE_GLASS : CLEAR2;
    const paint = {
      ...gel(glass, CAPSULE),
      pad: [0, 16],
      text: "body",
      ink: {
        text: s.tone === "bad" && !s.pressed ? c.bad : "#000000"
      }
    };
    return s.variant === "pill" ? {
      ...paint,
      shadow: 1,
      pad: [0, 12]
    } : paint;
  }
  function badgeFill(tone) {
    switch (tone) {
      case "warn":
        return "#a86a08";
      case "bad":
        return "#d0473c";
      case "good":
        return "#3a8a32";
      case "accent":
        return BLUE;
      case "note":
        return "#8e5cc2";
      default:
        return "#8b9cb5";
    }
  }
  var ALL_WHITE = {
    text: WHITE,
    muted: WHITE,
    faint: WHITE,
    accent: WHITE,
    good: WHITE,
    warn: WHITE,
    bad: WHITE,
    note: WHITE
  };
  function glyphs(name, _size, state) {
    if (state.variant === "caption" || name === "grip")
      return NO_GLYPH;
    return null;
  }
  var METRICS = {
    target: 26,
    rowPad: 5,
    gutter: 10,
    bar: 32,
    radius: 5,
    caption: 22,
    menubar: 22,
    status: 20,
    control: 22,
    scrollbar: 15,
    captionButton: [12, 12],
    buttonMin: 70,
    thumbInset: 2,
    toggle: [14, 14],
    knob: [14, 14]
  };
  var AQUA_THEME = defineTheme({
    id: "aqua",
    label: "Aqua",
    scheme: "light",
    color: c,
    face: {
      ...FACES,
      title: FACES.strong
    },
    metric: METRICS,
    compact: {
      ...METRICS,
      target: 22,
      rowPad: 4,
      bar: 26
    },
    traits: {
      caption: true,
      captionControls: "leading",
      captionTrio: true,
      titleAlign: "center",
      commands: "bar",
      unifiedBars: true,
      actions: "footer",
      picker: "popup",
      back: "glyph",
      scroll: "overlay",
      scrollButtons: false,
      sheets: "window",
      dialogCaption: false,
      defaultLast: true,
      dialogButtons: "trailing",
      rowRules: true,
      sectionCaps: true,
      focusRing: true,
      motion: "slide"
    },
    parts: {
      canvas: {
        fill: WINDOW
      },
      pane: {
        fill: WHITE
      },
      "pane.detail": {
        fill: WHITE
      },
      sidebar: (s) => s.variant === "panel" ? {
        fill: WINDOW,
        shadow: 3,
        under: [{
          l: 0,
          w: 1,
          fill: "#8e8e8e"
        }],
        pad: [0, 0, 0, 1]
      } : {
        fill: "#e3e9f1",
        ink: {
          muted: "#5c6a7c",
          faint: "#7c8a9c"
        }
      },
      caption: captionPaint,
      "caption.button": (s) => {
        const live = !s.disabled && s.active;
        const stops = live ? LIGHTS[s.variant ?? "close"] ?? LIGHTS.close : ["#f2f2f2", "#cfcfcf", "#a6a6a6"];
        return {
          gradient: [stops[0], stops[1]],
          border: stops[2],
          radius: 6,
          opacity: s.pressed ? 0.75 : 1,
          under: [{
            t: 2,
            l: 4,
            r: 4,
            h: 3,
            radius: 1.5,
            gradient: ["#ffffffd0", "#ffffff20"]
          }]
        };
      },
      menubar: {
        gradient: ["#f6f6f6", "#e2e2e2"],
        pad: [0, 6]
      },
      "menubar.item": (s) => ({
        gradient: s.selected || s.pressed || s.hovered ? ["#5f93e8", "#2d66d0"] : undefined,
        pad: [3, 8],
        ink: s.selected || s.pressed || s.hovered ? ON_BLUE : undefined
      }),
      status: {
        gradient: ["#e9e9e9", "#d6d6d6"],
        pad: [0, 10],
        under: [{
          t: 0,
          h: 1,
          fill: "#a9a9a9"
        }, {
          t: 1,
          h: 1,
          fill: "#f6f6f6"
        }],
        ink: {
          text: "#3c3c3c"
        }
      },
      "status.cell": {},
      bar: (s) => s.variant === "footer" ? {
        fill: "#e4e4e4",
        under: [{
          t: 0,
          h: 1,
          fill: "#bdbdbd"
        }]
      } : {
        gradient: [SHEET[1], SHEET[2]],
        pad: [0, 8],
        under: [{
          b: 0,
          h: 1,
          fill: "#7f7f7f"
        }],
        ink: {
          muted: "#3f3f3f"
        }
      },
      "bar.button": (s) => {
        if (s.disabled)
          return {
            ...gel({
              ...CLEAR2,
              rim: "#aeaeae"
            }, CAPSULE),
            pad: [0, 11],
            ink: {
              accent: "#9c9c9c",
              bad: "#9c9c9c",
              text: "#9c9c9c"
            },
            opacity: 1
          };
        if (s.selected)
          return {
            ...gel(GRAPHITE, CAPSULE),
            pad: [0, 11],
            ink: {
              accent: WHITE,
              bad: WHITE,
              text: WHITE
            }
          };
        return {
          ...gel(s.pressed ? CLEAR_DOWN : CLEAR2, CAPSULE),
          pad: [0, 11],
          ink: {
            accent: "#1c1c1c",
            bad: c.bad,
            text: "#1c1c1c"
          }
        };
      },
      row: (s) => s.selected ? {
        gradient: ["#5d94d6", "#2f6fc4"],
        pad: [5, 10],
        ink: ON_BLUE,
        under: [{
          t: 0,
          h: 1,
          fill: "#76a4de"
        }]
      } : {
        fill: s.pressed ? "#dfe9fa" : s.hovered ? "#eef3fb" : undefined,
        pad: [5, 10]
      },
      section: (s) => s.variant === "panel" ? {
        gradient: ["#e9e9e9", "#d5d5d5"],
        pad: [4, 8, 4, 10],
        text: "strong",
        ink: {
          text: "#2a2a2a"
        },
        under: [{
          b: 0,
          h: 1,
          fill: "#a2a2a2"
        }]
      } : {
        fill: "#f1f4f8",
        pad: [6, 10, 3, 10],
        text: "caption",
        ink: {
          text: "#62707f",
          faint: "#8a96a4"
        }
      },
      divider: (s) => ({
        fill: s.variant === "panes" ? "#9d9d9d" : "#e0e0e0"
      }),
      button,
      field: (s) => ({
        fill: WHITE,
        border: s.tone === "good" ? c.good : s.selected ? "#5b96dd" : "#9d9d9d",
        radius: 3,
        pad: [4, 6],
        under: [{
          t: 1,
          l: 1,
          r: 1,
          h: 1,
          fill: "#dcdcdc"
        }]
      }),
      picker: (s) => ({
        ...gel(s.pressed ? CLEAR_DOWN : s.disabled ? {
          ...CLEAR2,
          rim: "#b4b4b4"
        } : CLEAR2, CAPSULE),
        pad: [0, 0, 0, 11],
        ink: s.disabled ? {
          text: "#9c9c9c"
        } : undefined,
        opacity: 1
      }),
      "picker.button": (s) => ({
        fill: s.disabled ? "#5a5a5a" : "#2b58a4",
        radius: CAPSULE - 1,
        ink: {
          text: WHITE
        },
        under: [{
          l: 1,
          t: 1,
          r: 1,
          b: 1,
          radius: CAPSULE - 2,
          gradient: s.disabled ? ["#a8a8a8", "#6c6c6c", "#8a8a8a"] : ["#8cc4f7", "#3a8ae4", "#62b0f2"],
          gradientMid: 0.5
        }, {
          l: 5,
          r: 5,
          t: 2,
          h: 5,
          radius: 3,
          gradient: ["#ffffffd8", "#ffffff18"]
        }]
      }),
      toggle: (s) => gel(s.selected ? BLUE_GLASS : CLEAR2, 3),
      "toggle.knob": {},
      segments: {},
      segment: (s) => s.selected ? {
        ...gel(BLUE_GLASS, 5),
        pad: [0, 12],
        ink: {
          text: "#000000"
        }
      } : {
        ...gel(s.pressed ? CLEAR_DOWN : CLEAR2, 5),
        pad: [0, 12]
      },
      progress: {
        fill: "#e6e6e6",
        border: "#8f8f8f",
        radius: 6,
        pad: 1
      },
      "progress.fill": {
        gradient: BLUE_GEL,
        radius: 5
      },
      card: (s) => ({
        fill: s.pressed ? "#e4e4e4" : "#f1f1f1",
        border: s.tone === "warn" ? "#dba036" : "#cbcbcb",
        radius: 6,
        pad: [6, 9]
      }),
      well: (s) => ({
        fill: "#f7f7f7",
        border: "#c6c6c6",
        radius: 3,
        pad: s.variant === "table" ? 1 : [5, 7]
      }),
      bubble: (s) => s.variant === "self" ? {
        gradient: ["#d9eaff", "#a9cdfb"],
        border: "#7daee9",
        radius: 11,
        pad: [5, 11],
        under: [gloss(9)]
      } : {
        gradient: ["#f7f7f7", "#dedede"],
        border: "#b4b4b4",
        radius: 11,
        pad: [5, 11],
        under: [gloss(9)]
      },
      badge: (s) => ({
        fill: badgeFill(s.tone),
        radius: 8,
        pad: [0, 6],
        text: "caption",
        ink: ALL_WHITE
      }),
      callout: (s) => ({
        fill: s.pressed ? "#ececec" : undefined,
        radius: 4
      }),
      tooltip: (s) => ({
        fill: "#ffffc8",
        border: "#c8c890",
        shadow: 2,
        pad: [3, 9],
        ink: {
          text: s.tone === "bad" ? c.bad : "#000000"
        }
      }),
      scrim: (s) => s.variant === "popover" ? {} : {
        fill: c.scrim
      },
      menu: {
        fill: "#fffffff4",
        border: "#b0b0b0",
        radius: 5,
        shadow: 3,
        pad: [4, 0]
      },
      "menu.item": (s) => ({
        gradient: s.focused || s.pressed || s.selected || s.hovered ? ["#5f93e8", "#2d66d0"] : undefined,
        pad: [5, 14, 5, 8],
        ink: s.focused || s.pressed || s.selected || s.hovered ? ON_BLUE : undefined,
        showsFocus: true
      }),
      "menu.title": (s) => s.variant === "menu" ? {
        pad: [7, 12, 4, 12],
        text: "caption",
        ink: {
          text: "#62707f"
        }
      } : {
        pad: [13, 18, 2, 18],
        text: "strong"
      },
      separator: {
        fill: "#d4d4d4"
      },
      dialog: {
        fill: WINDOW,
        border: "#8e8e8e",
        radius: 6,
        shadow: 3
      },
      "dialog.caption": captionPaint,
      "dialog.body": {},
      sheet: {
        fill: WINDOW,
        border: "#9a9a9a",
        shadow: 3
      },
      "scroll.track": {
        gradient: ["#d2d2d2", "#eeeeee", "#fbfbfb"],
        gradientDir: "right",
        gradientMid: 0.3,
        under: [{
          l: 0,
          w: 1,
          fill: "#a9a9a9"
        }]
      },
      "scroll.thumb": (s) => s.variant === "overlay" ? {
        fill: "#00000078",
        radius: 3
      } : {
        gradient: ["#a9cef7", "#4288e0", "#79b2f0"],
        gradientDir: "right",
        gradientMid: 0.55,
        border: "#3a66ad",
        radius: 6
      },
      "scroll.button": {},
      focus: {
        border: "#6ea5e8",
        borderWidth: 3,
        pad: 2
      },
      drag: {
        gradient: ["#5f93e8", "#2d66d0"],
        radius: 10,
        shadow: 2,
        pad: [3, 10],
        ink: ON_BLUE
      }
    },
    glyphs
  });

  // ../../framework/src/pocketui/themes/classic.ts
  var FACE = "#c0c0c0";
  var WHITE2 = "#ffffff";
  var LIGHT = "#dfdfdf";
  var SHADOW = "#808080";
  var BLACK = "#000000";
  var NAVY = "#000080";
  var INFO = "#ffffe1";
  var c2 = {
    canvas: FACE,
    surface: WHITE2,
    raised: FACE,
    selected: NAVY,
    line: SHADOW,
    text: BLACK,
    muted: "#404040",
    faint: SHADOW,
    accent: NAVY,
    accentFill: NAVY,
    onAccent: WHITE2,
    good: "#006400",
    warn: "#7a5c00",
    bad: "#a00000",
    note: "#600080",
    scrim: "#00000000",
    codeSurface: WHITE2,
    addFill: "#d8f0d8",
    delFill: "#f4d8d8",
    selection: "#a6caf0",
    caret: BLACK
  };
  var RAISED = {
    outerLight: WHITE2,
    outerDark: BLACK,
    innerLight: LIGHT,
    innerDark: SHADOW
  };
  var PRESSED = {
    outerLight: BLACK,
    outerDark: WHITE2,
    innerLight: SHADOW,
    innerDark: LIGHT
  };
  var WINDOW2 = {
    outerLight: LIGHT,
    outerDark: BLACK,
    innerLight: WHITE2,
    innerDark: SHADOW
  };
  var SUNKEN = {
    outerLight: SHADOW,
    outerDark: WHITE2,
    innerLight: BLACK,
    innerDark: LIGHT
  };
  var DENT = {
    outerLight: SHADOW,
    outerDark: WHITE2
  };
  var RIDGE = {
    outerLight: WHITE2,
    outerDark: SHADOW
  };
  var ETCHED = {
    outerLight: SHADOW,
    outerDark: WHITE2,
    innerLight: WHITE2,
    innerDark: SHADOW
  };
  var ON_NAVY = {
    text: WHITE2,
    muted: "#d0d4ff",
    faint: "#b0b4e8",
    accent: WHITE2,
    good: "#c8ffc8",
    warn: "#ffffa0",
    bad: "#ffc0c0",
    note: "#e8c8ff"
  };
  var captionPaint2 = (s) => ({
    gradient: s.active ? [NAVY, "#1084d0"] : [SHADOW, "#b5b5b5"],
    gradientDir: "right",
    pad: [0, 2, 0, 4],
    text: "strong",
    ink: {
      text: s.active ? WHITE2 : FACE
    }
  });
  function button2(s) {
    const ink = {
      text: s.disabled ? SHADOW : s.tone === "bad" ? c2.bad : BLACK
    };
    const base = {
      fill: FACE,
      bevel: s.pressed ? PRESSED : RAISED,
      pad: [3, 12],
      text: "body",
      ink,
      nudge: s.pressed ? [1, 1] : undefined,
      opacity: 1
    };
    if (s.variant === "plain")
      return {
        ...base,
        bevel: s.pressed ? DENT : undefined
      };
    if (s.variant === "pill")
      return {
        ...base,
        pad: [2, 9]
      };
    if (s.variant === "filled" && !s.disabled)
      return {
        fill: BLACK,
        pad: [4, 13],
        text: "body",
        ink,
        nudge: base.nudge,
        under: [{
          l: 1,
          t: 1,
          r: 1,
          b: 1,
          fill: FACE,
          bevel: s.pressed ? {
            outerLight: SHADOW,
            outerDark: SHADOW
          } : RAISED
        }]
      };
    return base;
  }
  var P = {
    close: ["##....##", ".##..##.", "..####..", "...##...", "..####..", ".##..##.", "##....##"],
    minimize: ["........", "........", "........", "........", "........", "######..", "######.."],
    zoom: ["#########", "#########", "#.......#", "#.......#", "#.......#", "#.......#", "#.......#", "#########"],
    up: ["...#...", "..###..", ".#####.", "#######"],
    down: ["#######", ".#####.", "..###..", "...#..."],
    left: ["...#", "..##", ".###", "####", ".###", "..##", "...#"],
    right: ["#...", "##..", "###.", "####", "###.", "##..", "#..."],
    check: ["......#", ".....##", "#...###", "##.###.", "#####..", ".###...", "..#...."],
    dot: [".##.", "####", "####", ".##."],
    more: ["##.##.##", "##.##.##"],
    plus: ["...##...", "...##...", "...##...", "########", "########", "...##...", "...##...", "...##..."],
    menu: ["########", "........", "########", "........", "########"]
  };
  function glyphs2(name, _size, state) {
    if (name === "grip")
      return NO_GLYPH;
    const rows = P[name === "back" ? "left" : name === "forward" || name === "disclosure" ? "right" : name === "updown" ? "down" : name];
    if (!rows)
      return null;
    return bitmap(rows, 1, state.disabled ? SHADOW : undefined);
  }
  var METRICS2 = {
    target: 26,
    rowPad: 4,
    gutter: 6,
    bar: 24,
    radius: 0,
    caption: 20,
    menubar: 21,
    status: 21,
    control: 23,
    scrollbar: 16,
    captionButton: [16, 14],
    buttonMin: 72,
    thumbInset: 0,
    toggle: [13, 13],
    knob: [13, 13]
  };
  var CLASSIC_THEME = defineTheme({
    id: "classic",
    label: "Classic 98",
    scheme: "light",
    color: c2,
    face: {
      ...FACES,
      title: FACES.strong
    },
    metric: METRICS2,
    compact: {
      ...METRICS2,
      target: 22,
      rowPad: 3,
      bar: 22,
      caption: 18
    },
    traits: {
      caption: true,
      captionControls: "trailing",
      captionTrio: false,
      titleAlign: "leading",
      commands: "menubar",
      unifiedBars: false,
      actions: "footer",
      picker: "popup",
      back: "glyph",
      scroll: "overlay",
      scrollButtons: true,
      sheets: "window",
      dialogCaption: true,
      defaultLast: false,
      dialogButtons: "center",
      rowRules: false,
      sectionCaps: false,
      focusRing: true,
      motion: "cut"
    },
    parts: {
      canvas: {
        fill: FACE
      },
      pane: {
        fill: WHITE2,
        bevel: SUNKEN,
        pad: 2
      },
      "pane.detail": {
        fill: WHITE2,
        bevel: SUNKEN,
        pad: 2
      },
      sidebar: (s) => s.variant === "panel" ? {
        fill: FACE,
        bevel: WINDOW2,
        pad: 3
      } : {
        fill: FACE,
        bevel: SUNKEN,
        pad: 2
      },
      caption: captionPaint2,
      "caption.button": (s) => ({
        fill: FACE,
        bevel: s.pressed ? PRESSED : RAISED,
        nudge: s.pressed ? [1, 1] : undefined,
        ink: {
          text: s.disabled ? SHADOW : BLACK
        },
        opacity: 1
      }),
      menubar: {
        fill: FACE,
        pad: [1, 2]
      },
      "menubar.item": (s) => ({
        fill: s.selected || s.pressed || s.hovered ? NAVY : undefined,
        pad: [2, 7],
        ink: s.selected || s.pressed || s.hovered ? ON_NAVY : undefined
      }),
      status: {
        fill: FACE,
        pad: [2, 1, 1, 1]
      },
      "status.cell": {
        bevel: DENT,
        pad: [1, 5]
      },
      bar: {
        fill: FACE,
        bevel: RIDGE,
        pad: [2, 4, 2, 6],
        ink: {
          muted: "#404040"
        }
      },
      "bar.button": (s) => ({
        fill: s.selected ? LIGHT : FACE,
        bevel: s.pressed || s.selected ? DENT : RIDGE,
        pad: [3, 8],
        nudge: s.pressed ? [1, 1] : undefined,
        ink: {
          accent: s.disabled ? SHADOW : BLACK,
          bad: s.disabled ? SHADOW : c2.bad,
          text: BLACK
        },
        opacity: 1
      }),
      row: (s) => ({
        fill: s.selected ? NAVY : s.pressed ? LIGHT : undefined,
        pad: [4, 6],
        ink: s.selected ? ON_NAVY : undefined
      }),
      section: {
        fill: FACE,
        bevel: RIDGE,
        pad: [2, 6],
        text: "body",
        ink: {
          text: BLACK,
          faint: "#404040"
        }
      },
      divider: {
        fill: SHADOW
      },
      button: button2,
      field: (s) => ({
        fill: s.disabled ? FACE : WHITE2,
        bevel: SUNKEN,
        pad: [4, 5],
        opacity: 1,
        ink: s.disabled ? {
          faint: SHADOW
        } : undefined
      }),
      picker: (s) => ({
        fill: s.disabled ? FACE : WHITE2,
        bevel: SUNKEN,
        pad: [2, 2, 2, 5],
        opacity: 1
      }),
      "picker.button": (s) => ({
        fill: FACE,
        bevel: s.pressed ? DENT : RAISED,
        ink: {
          text: BLACK
        }
      }),
      toggle: {
        fill: WHITE2,
        bevel: SUNKEN
      },
      "toggle.knob": {},
      segments: {},
      segment: (s) => ({
        fill: FACE,
        bevel: s.selected ? PRESSED : RAISED,
        pad: [3, 10],
        nudge: s.selected ? [1, 1] : undefined
      }),
      progress: {
        fill: FACE,
        bevel: DENT,
        pad: 2
      },
      "progress.fill": {
        fill: NAVY
      },
      card: (s) => ({
        fill: s.pressed ? LIGHT : FACE,
        bevel: ETCHED,
        pad: [6, 8]
      }),
      well: (s) => ({
        fill: WHITE2,
        bevel: SUNKEN,
        pad: s.variant === "table" ? 2 : [4, 6]
      }),
      bubble: (s) => s.variant === "self" ? {
        fill: INFO,
        border: BLACK,
        pad: [4, 8]
      } : {
        fill: WHITE2,
        border: SHADOW,
        pad: [4, 8]
      },
      badge: {
        fill: FACE,
        bevel: DENT,
        pad: [0, 4],
        text: "caption",
        ink: {
          muted: BLACK,
          faint: BLACK
        }
      },
      callout: (s) => ({
        fill: s.pressed ? LIGHT : undefined
      }),
      tooltip: (s) => ({
        fill: INFO,
        border: BLACK,
        pad: [3, 8],
        ink: {
          text: s.tone === "bad" ? c2.bad : BLACK
        }
      }),
      scrim: {},
      menu: {
        fill: FACE,
        bevel: WINDOW2,
        pad: 3
      },
      "menu.item": (s) => ({
        fill: s.focused || s.pressed || s.selected || s.hovered && !s.disabled ? NAVY : undefined,
        pad: [5, 10, 5, 6],
        ink: s.focused || s.pressed || s.selected || s.hovered && !s.disabled ? ON_NAVY : s.disabled ? {
          text: SHADOW
        } : undefined,
        showsFocus: true,
        opacity: 1
      }),
      "menu.title": {
        pad: [4, 8],
        text: "strong"
      },
      separator: {
        fill: SHADOW
      },
      dialog: {
        fill: FACE,
        bevel: WINDOW2,
        pad: 3
      },
      "dialog.caption": captionPaint2,
      "dialog.body": {},
      sheet: {
        fill: FACE,
        bevel: WINDOW2,
        pad: 3
      },
      "scroll.track": {
        fill: "#dcdcdc"
      },
      "scroll.thumb": (s) => s.variant === "overlay" ? {
        fill: "#000000a0"
      } : {
        fill: FACE,
        bevel: RAISED
      },
      "scroll.button": (s) => ({
        fill: FACE,
        bevel: s.pressed ? DENT : RAISED,
        nudge: s.pressed ? [1, 1] : undefined,
        ink: {
          text: BLACK
        },
        opacity: 1
      }),
      focus: {
        border: BLACK,
        borderWidth: 1,
        pad: 1,
        radius: 0
      },
      drag: {
        fill: INFO,
        border: BLACK,
        pad: [3, 8]
      }
    },
    glyphs: glyphs2
  });

  // ../../framework/src/pocketui/themes/luna.ts
  var FACE2 = "#ece9d8";
  var WHITE3 = "#ffffff";
  var BLUE2 = "#316ac5";
  var EDGE = "#7f9db9";
  var RULE = "#d6d2bf";
  var ORANGE = "#f0a52c";
  var c3 = {
    canvas: FACE2,
    surface: WHITE3,
    raised: "#f5f4ea",
    selected: BLUE2,
    line: "#aca899",
    text: "#000000",
    muted: "#55534a",
    faint: "#8f8c7c",
    accent: "#0f4cc0",
    accentFill: BLUE2,
    onAccent: WHITE3,
    good: "#2a7a22",
    warn: "#a35f00",
    bad: "#b4261a",
    note: "#6a3d9a",
    scrim: "#00000000",
    codeSurface: "#fbfaf5",
    addFill: "#dff3d8",
    delFill: "#f8dcd8",
    selection: "#b9d1f5",
    caret: "#000000"
  };
  var ON_BLUE2 = {
    text: WHITE3,
    muted: "#d9e5fa",
    faint: "#bfd2f4",
    accent: WHITE3,
    good: "#d2ffcc",
    warn: "#fff0b0",
    bad: "#ffd2cc",
    note: "#ecd9ff"
  };
  var captionPaint3 = (s) => ({
    gradient: s.active ? ["#2f8bff", "#0453e0", "#0a44c8"] : ["#a3b9ef", "#7c97df", "#738bd6"],
    gradientMid: 0.2,
    under: [{
      t: 0,
      h: 1,
      fill: s.active ? "#59a5ff" : "#b9caf3"
    }, {
      b: 0,
      h: 1,
      fill: s.active ? "#0738b0" : "#6a80c8"
    }],
    pad: [0, 4, 0, 7],
    text: "strong",
    ink: {
      text: WHITE3
    }
  });
  var GEL = ["#ffffff", "#f3f1e7", "#d9d5c3"];
  var GEL_DOWN = ["#d6d2c2", "#e6e3d6", "#f1efe6"];
  function button3(s) {
    if (s.disabled)
      return {
        fill: "#f5f4ea",
        border: "#c9c7ba",
        radius: 3,
        pad: [4, 14],
        text: "body",
        ink: {
          text: "#aca899"
        },
        opacity: 1
      };
    const ink = {
      text: s.tone === "bad" ? c3.bad : "#000000"
    };
    const base = {
      gradient: s.pressed ? GEL_DOWN : GEL,
      gradientMid: 0.8,
      border: "#003c74",
      radius: 3,
      pad: [4, 14],
      text: "body",
      ink
    };
    if (s.variant === "plain")
      return {
        fill: s.pressed ? "#e2dfd0" : undefined,
        radius: 3,
        pad: [4, 10],
        text: "body",
        ink: {
          text: s.tone === "bad" ? c3.bad : c3.accent
        }
      };
    if (s.variant === "pill")
      return {
        ...base,
        radius: 10,
        shadow: 1,
        pad: [3, 11]
      };
    if (s.focused || s.hovered && !s.pressed)
      return {
        ...base,
        under: [{
          l: 1,
          t: 1,
          r: 1,
          b: 1,
          radius: 2,
          border: ORANGE,
          borderWidth: 2
        }],
        showsFocus: true
      };
    if (s.variant === "filled" && !s.pressed)
      return {
        ...base,
        under: [{
          l: 1,
          t: 1,
          r: 1,
          b: 1,
          radius: 2,
          border: "#8fb2ec",
          borderWidth: 2
        }]
      };
    return base;
  }
  function glyphs3(name, size, state) {
    if (name === "grip") {
      const shapes = [];
      for (let i = 0;i < 4; i++)
        shapes.push({
          x: 1,
          y: i * 2,
          w: 6,
          h: 1,
          color: i % 2 === 0 ? "#eef4fe" : "#8ca6dc"
        });
      return {
        w: 8,
        h: 8,
        shapes
      };
    }
    if (state.variant === "caption") {
      const s = size;
      const t = 2;
      if (name === "close")
        return {
          w: s,
          h: s,
          shapes: [stroke(s / 2, s / 2, s * 1.1, t, 45), stroke(s / 2, s / 2, s * 1.1, t, -45)]
        };
      return null;
    }
    if (name === "updown")
      return stockGlyph("down", size);
    if (name === "check" && state.variant === "toggle")
      return {
        w: size,
        h: size,
        shapes: [{
          ...stroke(size * 0.28, size * 0.66, size * 0.42, 2, 45),
          color: "#21a121"
        }, {
          ...stroke(size * 0.63, size * 0.5, size * 0.8, 2, -51),
          color: "#21a121"
        }]
      };
    return null;
  }
  var METRICS3 = {
    target: 26,
    rowPad: 4,
    gutter: 8,
    bar: 28,
    radius: 3,
    caption: 26,
    menubar: 21,
    status: 21,
    control: 23,
    scrollbar: 17,
    captionButton: [21, 21],
    buttonMin: 72,
    thumbInset: 0,
    toggle: [13, 13],
    knob: [13, 13]
  };
  var LUNA_THEME = defineTheme({
    id: "luna",
    label: "XP",
    scheme: "light",
    color: c3,
    face: {
      ...FACES,
      title: FACES.strong
    },
    metric: METRICS3,
    compact: {
      ...METRICS3,
      target: 22,
      rowPad: 3,
      bar: 24,
      caption: 22
    },
    traits: {
      caption: true,
      captionControls: "trailing",
      captionTrio: false,
      titleAlign: "leading",
      commands: "menubar",
      unifiedBars: false,
      actions: "footer",
      picker: "popup",
      back: "label",
      scroll: "overlay",
      scrollButtons: true,
      sheets: "window",
      dialogCaption: true,
      defaultLast: false,
      dialogButtons: "trailing",
      rowRules: false,
      sectionCaps: false,
      focusRing: true,
      motion: "slide"
    },
    parts: {
      canvas: {
        fill: FACE2
      },
      pane: {
        fill: WHITE3,
        border: EDGE,
        pad: 1
      },
      "pane.detail": {
        fill: WHITE3,
        border: EDGE,
        pad: 1
      },
      sidebar: (s) => ({
        gradient: ["#e4ebfa", "#d3def6"],
        border: s.variant === "panel" ? "#3f6bc4" : EDGE,
        shadow: s.variant === "panel" ? 2 : 0,
        pad: 1,
        ink: {
          muted: "#3f5d9c",
          faint: "#6b83b8",
          accent: "#215dc6"
        }
      }),
      caption: captionPaint3,
      "caption.button": (s) => {
        const red = s.variant === "close";
        const stops = s.pressed ? red ? ["#a3260c", "#c23c1c", "#d9603f"] : ["#1a3fae", "#2a5fd8", "#4f8bf2"] : red ? ["#f0a48b", "#d8492a", "#b93011"] : ["#6fa8fb", "#2c63de", "#1c48bd"];
        return {
          gradient: stops,
          gradientMid: 0.45,
          border: WHITE3,
          radius: 3,
          ink: {
            text: WHITE3
          },
          opacity: s.disabled ? 0.55 : 1
        };
      },
      menubar: {
        fill: FACE2,
        pad: [1, 3],
        under: [{
          b: 0,
          h: 1,
          fill: RULE
        }]
      },
      "menubar.item": (s) => ({
        fill: s.selected || s.pressed || s.hovered ? BLUE2 : undefined,
        pad: [3, 7],
        ink: s.selected || s.pressed || s.hovered ? ON_BLUE2 : undefined
      }),
      status: {
        fill: FACE2,
        pad: [2, 4, 1, 4],
        under: [{
          t: 0,
          h: 1,
          fill: "#c5c2b2"
        }, {
          t: 1,
          h: 1,
          fill: WHITE3
        }]
      },
      "status.cell": {
        pad: [1, 4]
      },
      bar: {
        gradient: ["#fdfcf8", "#ebe8d7"],
        pad: [2, 5, 2, 8],
        under: [{
          b: 0,
          h: 1,
          fill: RULE
        }],
        ink: {
          muted: c3.muted
        }
      },
      "bar.button": (s) => {
        const ink = {
          accent: s.disabled ? "#aca899" : "#000000",
          bad: s.disabled ? "#aca899" : c3.bad,
          text: "#000000"
        };
        if (s.selected)
          return {
            fill: WHITE3,
            border: BLUE2,
            radius: 3,
            pad: [4, 8],
            ink,
            opacity: 1
          };
        return {
          gradient: s.pressed ? ["#dcd9c9", "#eeece2"] : ["#ffffff", "#ebe8d8"],
          border: s.pressed ? "#9d9a8a" : "#cdcabb",
          radius: 3,
          pad: [4, 8],
          ink,
          opacity: 1
        };
      },
      row: (s) => ({
        fill: s.selected ? BLUE2 : s.pressed ? "#dfe8f8" : s.hovered ? "#f1f5fc" : undefined,
        pad: [4, 8],
        ink: s.selected ? ON_BLUE2 : undefined
      }),
      section: {
        fill: WHITE3,
        pad: [7, 8, 3, 8],
        text: "strong",
        ink: {
          text: "#0c3dab",
          faint: "#6b83b8"
        },
        under: [{
          b: 0,
          l: 8,
          r: 8,
          h: 1,
          gradient: ["#7a9be0", "#ffffff"],
          gradientDir: "right"
        }]
      },
      divider: {
        fill: RULE
      },
      button: button3,
      field: (s) => ({
        fill: s.disabled ? "#f5f4ea" : WHITE3,
        border: s.tone === "good" ? c3.good : EDGE,
        pad: [4, 6],
        opacity: 1
      }),
      picker: (s) => ({
        fill: s.disabled ? "#f5f4ea" : WHITE3,
        border: EDGE,
        pad: [1, 1, 1, 6],
        opacity: 1
      }),
      "picker.button": (s) => ({
        gradient: s.pressed ? ["#a9bef0", "#bdcff7"] : ["#cfdcfe", "#b6c9f6"],
        border: "#ffffff",
        radius: 2,
        ink: {
          text: "#4d6185"
        }
      }),
      toggle: {
        gradient: ["#dcdcd5", "#ffffff"],
        gradientDir: "right",
        border: "#1c5180"
      },
      "toggle.knob": {},
      segments: {},
      segment: (s) => s.selected ? {
        fill: WHITE3,
        border: "#919b9c",
        radius: 3,
        pad: [3, 10],
        under: [{
          t: 0,
          l: 1,
          r: 1,
          h: 2,
          fill: "#e68b2c"
        }]
      } : {
        gradient: s.pressed ? GEL_DOWN : ["#ffffff", "#ece9d8"],
        border: "#919b9c",
        radius: 3,
        pad: [3, 10]
      },
      progress: {
        fill: WHITE3,
        border: "#686868",
        radius: 3,
        pad: 1
      },
      "progress.fill": {
        gradient: ["#b7ec9f", "#35b825", "#6fd75c"],
        radius: 2
      },
      card: (s) => ({
        fill: s.pressed ? "#efeee4" : "#fbfaf5",
        border: s.tone === "warn" ? "#e0a030" : "#d0d0bf",
        radius: 4,
        pad: [6, 9]
      }),
      well: (s) => ({
        fill: WHITE3,
        border: "#aca899",
        pad: s.variant === "table" ? 1 : [5, 7]
      }),
      bubble: (s) => s.variant === "self" ? {
        gradient: ["#eef4fe", "#dbe7fb"],
        border: "#a7c0ee",
        radius: 6,
        pad: [5, 9]
      } : {
        fill: WHITE3,
        border: "#d0d0bf",
        radius: 6,
        pad: [5, 9]
      },
      badge: {
        fill: "#f1efe2",
        border: "#d0d0bf",
        radius: 2,
        pad: [0, 5],
        text: "caption"
      },
      callout: (s) => ({
        fill: s.pressed ? "#efeee4" : undefined,
        radius: 3
      }),
      tooltip: (s) => ({
        fill: "#ffffe1",
        border: "#000000",
        shadow: 1,
        pad: [3, 8],
        ink: {
          text: s.tone === "bad" ? c3.bad : "#000000"
        }
      }),
      scrim: {},
      menu: {
        fill: WHITE3,
        border: "#aca899",
        shadow: 2,
        pad: 2
      },
      "menu.item": (s) => ({
        fill: s.focused || s.pressed || s.selected || s.hovered && !s.disabled ? BLUE2 : undefined,
        pad: [5, 10, 5, 6],
        ink: s.focused || s.pressed || s.selected || s.hovered && !s.disabled ? ON_BLUE2 : s.disabled ? {
          text: "#aca899"
        } : undefined,
        showsFocus: true,
        opacity: 1
      }),
      "menu.title": {
        pad: [4, 8],
        text: "strong"
      },
      separator: {
        fill: "#aca899"
      },
      dialog: {
        fill: "#0a52de",
        radius: 6,
        shadow: 3,
        pad: [0, 3, 3, 3]
      },
      "dialog.caption": (s) => ({
        ...captionPaint3(s),
        pad: [0, 2, 0, 5]
      }),
      "dialog.body": {
        fill: FACE2
      },
      sheet: {
        fill: "#0a52de",
        shadow: 3,
        pad: [0, 3, 3, 3]
      },
      "scroll.track": {
        gradient: ["#f0efe8", "#fdfdfa"],
        gradientDir: "right"
      },
      "scroll.thumb": (s) => s.variant === "overlay" ? {
        fill: "#1d4fa8a8",
        radius: 2
      } : {
        gradient: s.pressed ? ["#a9bef0", "#bdcff7"] : ["#cfdcfe", "#b6c9f6"],
        gradientDir: "right",
        border: "#ffffff",
        radius: 2,
        under: [{
          l: 0,
          t: 0,
          r: 0,
          b: 0,
          radius: 3,
          border: "#9fb5e6"
        }]
      },
      "scroll.button": (s) => ({
        gradient: s.pressed ? ["#a9bef0", "#bdcff7"] : ["#cfdcfe", "#b6c9f6"],
        gradientDir: "right",
        border: "#ffffff",
        radius: 2,
        ink: {
          text: s.disabled ? "#aebbd8" : "#4d6185"
        },
        opacity: 1,
        under: [{
          l: 0,
          t: 0,
          r: 0,
          b: 0,
          radius: 3,
          border: "#9fb5e6"
        }]
      }),
      focus: {
        border: ORANGE,
        borderWidth: 2,
        pad: 1
      },
      drag: {
        fill: "#ffffe1",
        border: "#000000",
        shadow: 1,
        pad: [3, 8]
      }
    },
    glyphs: glyphs3
  });

  // ../../framework/src/pocketui/themes/pocket.ts
  var DARK = {
    canvas: "#0c0e11",
    surface: "#13161a",
    raised: "#1b1f25",
    selected: "#232a36",
    line: "#272c34",
    text: "#e7e9ec",
    muted: "#98a1ad",
    faint: "#5f6772",
    accent: "#7fb0ff",
    accentFill: "#2f5fb3",
    onAccent: "#ffffff",
    good: "#5fcb8a",
    warn: "#e5b84a",
    bad: "#f2707a",
    note: "#b79bf2",
    scrim: "#000000b0",
    codeSurface: "#0f1216",
    addFill: "#12301f",
    delFill: "#3a1a1f",
    selection: "#2f5fb3",
    caret: "#7fb0ff"
  };
  var c4 = DARK;
  var REGULAR_METRICS = {
    target: 32,
    rowPad: 7,
    gutter: 10,
    bar: 30,
    radius: 6,
    caption: 26,
    menubar: 24,
    status: 20,
    control: 26,
    scrollbar: 0,
    captionButton: [22, 22],
    buttonMin: 0,
    thumbInset: 0,
    toggle: [30, 18],
    knob: [14, 14]
  };
  var COMPACT_METRICS = {
    ...REGULAR_METRICS,
    target: 26,
    rowPad: 5,
    gutter: 8,
    bar: 24,
    radius: 4,
    control: 22
  };
  var toneOf = (tone, fallback) => tone === undefined || tone === "plain" ? fallback : c4[tone];
  function button4(s) {
    if (s.variant === "filled") {
      return {
        fill: s.pressed ? s.tone === "bad" ? "#a63a44" : "#3d74d1" : s.tone === "bad" ? "#8f2f38" : c4.accentFill,
        radius: 6,
        pad: [3, 10],
        text: "strong",
        ink: {
          text: c4.onAccent
        }
      };
    }
    if (s.variant === "pill")
      return {
        fill: s.pressed ? c4.selected : c4.raised,
        border: c4.line,
        radius: 12,
        shadow: 2,
        pad: [4, 10],
        text: "caption"
      };
    if (s.variant === "plain")
      return {
        fill: s.pressed ? c4.selected : undefined,
        radius: 6,
        pad: [3, 10],
        text: "strong",
        ink: {
          text: toneOf(s.tone, c4.accent)
        }
      };
    return {
      fill: s.pressed ? c4.selected : c4.raised,
      radius: 6,
      pad: [3, 10],
      text: "strong",
      ink: {
        text: toneOf(s.tone, c4.accent)
      }
    };
  }
  var POCKET_THEME = defineTheme({
    id: "pocket",
    label: "Pocket",
    scheme: "dark",
    color: c4,
    face: FACES,
    metric: REGULAR_METRICS,
    compact: COMPACT_METRICS,
    traits: {
      caption: false,
      captionControls: "trailing",
      captionTrio: false,
      titleAlign: "leading",
      commands: "bar",
      unifiedBars: false,
      actions: "heading",
      picker: "row",
      back: "label",
      scroll: "overlay",
      scrollButtons: false,
      sheets: "sheet",
      dialogCaption: false,
      defaultLast: true,
      dialogButtons: "trailing",
      rowRules: false,
      sectionCaps: true,
      focusRing: true,
      motion: "slide"
    },
    parts: {
      canvas: {
        fill: c4.canvas
      },
      pane: {
        fill: c4.surface
      },
      "pane.detail": {
        fill: c4.canvas
      },
      sidebar: (s) => s.variant === "panel" ? {
        fill: c4.surface,
        shadow: 3,
        under: [{
          l: 0,
          w: 1,
          fill: c4.line
        }],
        pad: [0, 0, 0, 1]
      } : {
        fill: c4.surface
      },
      caption: {
        fill: c4.surface,
        pad: [0, 8],
        text: "strong"
      },
      "caption.button": (s) => ({
        fill: s.pressed ? c4.selected : undefined,
        radius: 6
      }),
      menubar: {
        fill: c4.surface,
        pad: [0, 4]
      },
      "menubar.item": (s) => ({
        fill: s.selected || s.pressed ? c4.selected : undefined,
        radius: 4,
        pad: [3, 8],
        text: "strong"
      }),
      status: {
        fill: c4.surface,
        pad: [0, 10],
        under: [{
          t: 0,
          h: 1,
          fill: c4.line
        }],
        ink: {
          text: c4.muted
        }
      },
      "status.cell": {},
      bar: {
        fill: c4.surface,
        pad: [0, 6, 0, 10]
      },
      "bar.button": (s) => ({
        fill: s.pressed || s.selected ? c4.selected : s.hovered && !s.disabled ? c4.raised : undefined,
        radius: 6,
        pad: [5, 7],
        text: "strong",
        ink: s.disabled ? {
          accent: c4.faint,
          bad: c4.faint
        } : undefined,
        opacity: 1
      }),
      row: (s) => ({
        fill: s.focused ? s.selected ? "#2c3a52" : c4.raised : s.pressed ? c4.raised : s.selected ? c4.selected : s.hovered ? "#171b20" : undefined,
        pad: [7, 10],
        showsFocus: true
      }),
      section: {
        fill: c4.surface,
        pad: [6, 10, 3, 10],
        text: "caption",
        ink: {
          text: c4.muted
        }
      },
      divider: {
        fill: c4.line
      },
      button: button4,
      field: (s) => ({
        fill: c4.canvas,
        border: s.tone === "good" ? c4.good : s.selected ? c4.accent : c4.line,
        radius: 6,
        pad: [5, 8]
      }),
      picker: {},
      "picker.button": {},
      toggle: (s) => ({
        fill: s.selected ? c4.accentFill : c4.raised,
        border: s.selected ? c4.accentFill : c4.line,
        radius: 9,
        pad: 2
      }),
      "toggle.knob": (s) => ({
        fill: s.selected ? "#ffffff" : c4.muted,
        radius: 7
      }),
      segments: {
        fill: c4.raised,
        radius: 6,
        pad: 2
      },
      segment: (s) => ({
        fill: s.selected ? c4.selected : s.pressed ? c4.surface : undefined,
        radius: 4,
        pad: [3, 10],
        text: "strong",
        ink: {
          text: s.selected ? c4.text : c4.muted
        }
      }),
      progress: {
        fill: c4.raised,
        radius: 3
      },
      "progress.fill": {
        fill: c4.accentFill,
        radius: 3
      },
      card: (s) => ({
        fill: s.pressed ? c4.raised : c4.surface,
        border: s.tone === "warn" ? c4.warn : c4.line,
        radius: 6,
        pad: [5, 8]
      }),
      well: (s) => ({
        fill: c4.codeSurface,
        border: c4.line,
        radius: 4,
        pad: s.variant === "table" ? 1 : [5, 7]
      }),
      bubble: {
        fill: c4.raised,
        radius: 8,
        pad: [6, 10]
      },
      badge: {
        fill: c4.raised,
        radius: 3,
        pad: [1, 5],
        text: "caption"
      },
      callout: (s) => ({
        fill: s.pressed ? c4.surface : undefined,
        radius: 4
      }),
      tooltip: (s) => ({
        fill: s.tone === "bad" ? "#5a1f26" : c4.raised,
        border: s.tone === "bad" ? c4.bad : c4.line,
        radius: 6,
        shadow: 2,
        pad: [5, 12],
        text: "strong"
      }),
      scrim: (s) => s.variant === "popover" ? {} : {
        fill: c4.scrim
      },
      menu: {
        fill: c4.surface,
        border: c4.line,
        radius: 8,
        shadow: 3,
        pad: [4, 0]
      },
      "menu.item": (s) => ({
        fill: s.focused || s.selected || s.hovered ? c4.selected : s.pressed ? c4.raised : undefined,
        pad: [8, 10],
        text: "strong",
        showsFocus: true
      }),
      "menu.title": (s) => s.variant === "menu" ? {
        pad: [7, 10, 5, 10],
        text: "caption",
        ink: {
          text: c4.muted
        }
      } : {
        pad: s.variant === "dialog" ? [12, 14, 0, 14] : [8, 10, 6, 10]
      },
      separator: {
        fill: c4.line
      },
      dialog: {
        fill: c4.surface,
        border: c4.line,
        radius: 8,
        shadow: 3
      },
      "dialog.caption": {
        fill: c4.surface,
        pad: [0, 8],
        text: "strong"
      },
      "dialog.body": {},
      sheet: {
        fill: c4.surface,
        border: c4.line,
        shadow: 3
      },
      "scroll.track": {},
      "scroll.thumb": {
        fill: "#aab4c0a0",
        radius: 2
      },
      "scroll.button": {},
      focus: {
        border: c4.accent,
        borderWidth: 2,
        pad: 1
      },
      drag: {
        fill: c4.accentFill,
        radius: 6,
        shadow: 3,
        pad: [4, 9],
        text: "strong",
        ink: {
          text: c4.onAccent
        }
      }
    },
    glyphs: (name, _size, state) => name === "check" && state.variant === "toggle" ? NO_GLYPH : null
  });

  // ../../framework/src/pocketui/themes/index.ts
  var DEFAULT_THEME = POCKET_THEME;

  // ../../framework/src/pocketui/ui/mount.ts
  var UIContext = createContext();
  function useUI() {
    const ui = useContext(UIContext);
    if (!ui)
      throw new Error("PocketUI: useUI() outside <PocketUI>");
    return ui;
  }
  function surfaceSize(surface) {
    if (surface === "auxiliary") {
      const auxiliary = auxiliaryViewport();
      if (auxiliary)
        return {
          width: auxiliary.width,
          height: auxiliary.height
        };
    }
    const viewport = hostViewport(getOps());
    return {
      width: viewport?.w ?? SCREEN_W,
      height: viewport?.h ?? SCREEN_H
    };
  }
  function mountPocketUI(setup) {
    return mount(() => {
      const props = typeof setup === "function" ? setup() : setup;
      const surface = props.surface ?? (hasAuxiliarySurface() ? "auxiliary" : "primary");
      if (surface === "primary")
        return PocketUI({
          ...props,
          surface
        });
      return AuxiliarySurface({
        get children() {
          return PocketUI({
            ...props,
            surface
          });
        }
      });
    });
  }
  function PocketUI(props) {
    const surface = props.surface ?? (hasAuxiliarySurface() ? "auxiliary" : "primary");
    const initial = surfaceSize(surface);
    const touch = surfaceHasTouch(surface);
    const [size, setSize] = createSignal({
      width: initial.width,
      height: initial.height
    });
    const hostKeyboard = typeof getOps().textSession === "function";
    const env = createMemo(() => deriveEnvironment({
      width: size().width,
      height: size().height,
      touch,
      buttons: modality.buttons,
      pointer: modality.pointer === "pointer",
      keyboard: modality.text === "keyboard",
      analog: modality.analog,
      form: modality.form,
      hostKeyboard,
      motion: animationClass,
      ...props.facts
    }));
    const idioms = createMemo(() => ({
      ...resolveIdioms(env()),
      ...props.idioms
    }));
    const first = props.theme ?? DEFAULT_THEME;
    let host;
    const view = View({
      ref: (node) => {
        host = node;
      },
      style: {
        width: initial.width,
        height: initial.height,
        overflow: 1,
        bgColor: first.color.canvas
      },
      debugName: "PocketUI"
    });
    const root = new UIRoot(host, initial.width, initial.height, first);
    const metric = createMemo(() => idioms().density === "compact" ? root.theme.compact : root.theme.metric);
    createRenderEffect(() => setProp(host, "style", {
      bgColor: root.theme.color.canvas
    }));
    const input = attachInput(root, {
      surface,
      touch: touch || modality.pointer === "pointer",
      buttons: modality.buttons
    });
    let frames = 0;
    const ui = {
      root,
      input,
      env,
      idioms,
      get theme() {
        return root.theme;
      },
      setTheme(theme) {
        if (theme === untrack(() => root.theme))
          return;
        root.theme = theme;
        if (untrack(idioms).transition !== "cut") {
          jump(host, "opacity", 0.35);
          animate(host, "opacity", 1, {
            dur: 180,
            easing: "out"
          });
        }
      },
      metric,
      size,
      resize(width, height) {
        if (width === root.width && height === root.height)
          return;
        setProp(host, "style", {
          width,
          height
        });
        if (host.parent && host.parent.type === host.type)
          setProp(host.parent, "style", {
            width,
            height
          });
        setSize({
          width,
          height
        });
        root.resize(width, height);
      },
      frame: () => frames,
      commands: undefined,
      transfer: undefined
    };
    onCleanup(surface === "auxiliary" ? onAuxiliaryViewport((width, height) => ui.resize(width, height)) : onViewport((width, height) => ui.resize(width, height)));
    ui.commands = createCommandCenter(ui);
    ui.transfer = createTransferCenter(ui);
    const owner = getOwner();
    const layer = root.addLayer(element(ZSTACK, {
      get children() {
        return catchError(() => provideUI(ui, props.children), (error) => console.error(`PocketUI: ${error instanceof Error ? error.stack ?? error.message : String(error)}`));
      }
    }), owner);
    onFrame((buttons) => {
      frames++;
      for (const hook of root.frameHooks)
        hook();
      input.frame(buttons);
      root.flush();
    });
    onCleanup(() => layer.remove());
    globalThis.__pocketUI = ui;
    props.ready?.(ui);
    return view;
  }
  function provideUI(ui, children) {
    return UIContext.Provider({
      value: ui,
      get children() {
        return CommandProvider({
          value: ui.commands,
          get children() {
            return children();
          }
        });
      }
    });
  }
  // ../../framework/src/pocketui/core/editor.ts
  var OPENING = new Set([40, 91, 123, 60, 34, 39, 96, 8220, 8216, 171, 8249]);

  // ../../framework/src/pocketui/ui/glyph.ts
  var CLEAR3 = "#00000000";
  function stepped(shape) {
    const [ax, ay, bx, by, cx, cy] = shape.tri;
    const top = Math.min(ay, by, cy);
    const bottom = Math.max(ay, by, cy);
    const apexUp = [ay, by, cy].filter((y) => y === top).length === 1;
    const left = Math.min(ax, bx, cx);
    const right = Math.max(ax, bx, cx);
    const course = (bottom - top) / 3;
    const out = [];
    for (let i = 0;i < 3; i++) {
      const share = ((apexUp ? i : 2 - i) + 0.5) / 3;
      const width = (right - left) * share;
      out.push({
        x: (left + right - width) / 2,
        y: top + i * course,
        w: width,
        h: course + 0.02,
        color: shape.color,
        opacity: shape.opacity
      });
    }
    return out;
  }

  class GlyphInstance extends Instance {
    marks = [];
    art = {
      w: 0,
      h: 0,
      shapes: []
    };
    ink = "#000000";
    constructor(glyphProps, parent, root) {
      super(glyphProps, parent, root);
      this.glyphProps = glyphProps;
      createRenderEffect(() => {
        const props = this.glyphProps;
        const size = props.size ?? 10;
        const state = {
          ...REST,
          ...props.state
        };
        const art = root.theme.glyph(props.glyph, size, state) ?? stockGlyph(props.glyph, size);
        const resized = art.w !== this.art.w || art.h !== this.art.h;
        this.art = art;
        this.ink = props.color ?? this.inkFor(props.tone);
        this.draw();
        if (resized)
          this.invalidate();
      });
      onCleanup(() => release2(this.pictureKey));
    }
    pictureKey = null;
    drawPicture() {
      const key = wantsRaster(this.art) ? markTexture(this.art, this.ink) : null;
      if (key !== this.pictureKey) {
        release2(this.pictureKey);
        this.pictureKey = key;
      } else
        release2(key);
      if (!key) {
        if (this.picture)
          setProp(this.picture, "style", {
            display: 1
          });
        return false;
      }
      for (const mark of this.marks.splice(0))
        detachNode(this.node, mark);
      if (!this.picture) {
        this.picture = createElement2("image");
        insertNode(this.node, this.picture);
      }
      setProp(this.picture, "style", {
        posType: 1,
        hitPass: 1,
        display: 0,
        insetL: Math.max(0, (this.w - this.art.w) / 2),
        insetT: Math.max(0, (this.h - this.art.h) / 2),
        width: this.art.w,
        height: this.art.h
      });
      getOps().setImage(this.picture.id, textureOf(key));
      return true;
    }
    draw() {
      if (this.drawPicture())
        return;
      const shapes = this.art.shapes.flatMap((shape) => shape.tri ? stepped(shape) : [shape]);
      const marks = this.marks;
      while (marks.length > shapes.length)
        detachNode(this.node, marks.pop());
      while (marks.length < shapes.length) {
        const node = createElement2("view");
        insertNode(this.node, node);
        marks.push(node);
      }
      const ox = Math.max(0, (this.w - this.art.w) / 2);
      const oy = Math.max(0, (this.h - this.art.h) / 2);
      for (let i = 0;i < shapes.length; i++) {
        const shape = shapes[i];
        const color = shape.color ?? this.ink;
        const style = {
          posType: 1,
          hitPass: 1,
          insetL: ox + shape.x,
          insetT: oy + shape.y,
          width: shape.w,
          height: shape.h,
          radius: shape.r ?? 0,
          rotate: shape.rot ?? 0,
          opacity: shape.opacity ?? 1,
          bgColor: shape.ring ? CLEAR3 : color,
          borderWidth: shape.ring ?? 0,
          borderColor: shape.ring ? color : CLEAR3,
          gradDir: -1
        };
        if (shape.gradient && !shape.ring) {
          style.gradFrom = shape.gradient[0];
          style.gradTo = shape.gradient[1];
          style.gradDir = 1;
          style.gradViaPos = NaN;
        }
        setProp(marks[i], "style", style);
      }
    }
    measureContent() {
      const pad = this.pad;
      return {
        w: Math.ceil(this.art.w) + pad.l + pad.r,
        h: Math.ceil(this.art.h) + pad.t + pad.b
      };
    }
    arrange() {
      this.draw();
    }
    blocksHit() {
      return this.interactive;
    }
  }
  var GLYPH = (props, parent, root) => new GlyphInstance(props, parent, root);

  // ../../framework/src/kinetics-core.ts
  var perTick2 = (at60) => TICKS_PER_SECOND === 60 ? at60 : at60 ** (60 / TICKS_PER_SECOND);
  var DECAY_NORMAL = perTick2(0.9672);
  var DECAY_FAST = perTick2(0.846);
  var TICK_DT = 1 / TICKS_PER_SECOND;

  // ../../framework/src/pocketui/ui/primitives.ts
  var VStack = (props) => element(VSTACK, props);
  var HStack = (props) => element(HSTACK, props);
  var Text2 = (props) => element(TEXT, props);
  var Glyph = (props) => element(GLYPH, props);
  // ../../framework/src/pocketui/ui/kit.tsx
  function Divider(props) {
    return createComponent2(HStack, {
      get padding() {
        return [0, 0, 0, props.inset ?? 0];
      },
      spacing: 8,
      get children() {
        return [createComponent2(VStack, {
          grow: 1,
          height: 1,
          part: "divider"
        }), createComponent2(Show, {
          get when() {
            return props.label;
          },
          get children() {
            return [createComponent2(Text2, {
              role: "caption",
              get tone() {
                return props.tone ?? "faint";
              },
              lines: 1,
              get children() {
                return props.label;
              }
            }), createComponent2(VStack, {
              grow: 1,
              height: 1,
              part: "divider"
            })];
          }
        })];
      }
    });
  }
  var PaneContext = createContext();
  // ../../framework/src/pocketui/core/markdown.ts
  var NEWLINE = 10;
  var BANG = 33;
  var AMP = 38;
  var STAR = 42;
  var LT = 60;
  var LBRACKET = 91;
  var BACKSLASH = 92;
  var RBRACKET = 93;
  var UNDERSCORE = 95;
  var BACKTICK = 96;
  var TILDE = 126;
  var STOPS = [];
  for (let i = 0;i < 128; i++)
    STOPS.push(0);
  STOPS[NEWLINE] = STOPS[BANG] = STOPS[AMP] = STOPS[STAR] = STOPS[LT] = STOPS[LBRACKET] = STOPS[BACKSLASH] = STOPS[RBRACKET] = 1;
  STOPS[UNDERSCORE] = STOPS[BACKTICK] = STOPS[TILDE] = STOPS[104] = 1;
  // main.tsx
  var fields = [{
    title: "AI",
    glyph: "plus"
  }, {
    title: "Blockchain",
    glyph: "disclosure"
  }, {
    title: "Marketing",
    glyph: "dot"
  }];
  function Catalog() {
    const ui = useUI();
    const [background, setBackground] = createSignal("#fff");
    const [ink, setInk] = createSignal("#000");
    const [muted, setMuted] = createSignal("#505050");
    const [accent, setAccent] = createSignal("#202020");
    Object.assign(globalThis, {
      setCatalogTheme(dark) {
        const text = dark ? "#fff" : "#000";
        const secondary = dark ? "#bdbdbd" : "#505050";
        const highlight = dark ? "#e9e9e9" : "#202020";
        setBackground(dark ? "#000" : "#fff");
        setInk(text);
        setMuted(secondary);
        setAccent(highlight);
        ui.setTheme({
          ...POCKET_THEME,
          color: {
            ...DARK,
            text,
            muted: secondary,
            accent: highlight
          }
        });
      }
    });
    return createComponent2(VStack, {
      width: "fill",
      height: "fill",
      get background() {
        return background();
      },
      padding: 22,
      spacing: 14,
      justify: "center",
      get children() {
        return [createComponent2(Text2, {
          role: "mono",
          get color() {
            return muted();
          },
          children: "VIBE SUPERMARKET"
        }), createComponent2(Divider, {}), createComponent2(For, {
          each: fields,
          children: (field) => createComponent2(HStack, {
            spacing: 12,
            align: "center",
            get children() {
              return [createComponent2(Glyph, {
                get glyph() {
                  return field.glyph;
                },
                get color() {
                  return accent();
                },
                size: 18
              }), createComponent2(Text2, {
                role: "title",
                get color() {
                  return ink();
                },
                get children() {
                  return field.title;
                }
              })];
            }
          })
        })];
      }
    });
  }
  mountPocketUI({
    children: () => createComponent2(Catalog, {})
  });
})();
