/**
 * Instance by DrewIt
 */

import {ranstring, toKebab} from "@assets/any"; import {DOMInterfaceError} from "@core/error"; import {ui} from "../../app/module";
import { Props } from "tippy.js";

export const NodeKeys = new Map<string, Node>()
export const StatesMap = new WeakMap<Node, string>()
export const UiDependencyMap = new WeakMap<Node, Array<{node: Node, fn: (data: any) => any}>>()

interface NodeMeta {
    belongsTo: DOMInterface
    onEventMap: Map<keyof GlobalEvents, ((ev?: Event) => void)[]>
    unEventSet: Set<keyof GlobalEvents>
    backStates: Map<string, {type: 'static' | 'computed', fn: Handler}>
    readonly This: UINode
}

type nodefn<K extends unknown> = ($: HTMLElement) => K

type FiberHandlers = {
    [K in keyof GlobalEvents as `on${string & K}`]?: (node: HTMLElement | SVGElement, event?: GlobalEvents[K]) => void
}

interface Fiber extends FiberHandlers {
    type?: NodeMetaTag
    id?: string
    uikey?: string
    style?: Partial<Record<keyof CSSStyleProperties, any>>
    class?: string
    innerHTML?: string
    append?: (nodefn<Node> | string | Node)[]
    states?: Record<string, (n: HTMLElement | SVGElement, ...args: any[]) => any>
    anims?: Record<string, {keys: MotionFrame[], opts?: UiMotionOptions, upon?: Node | nodefn<Node>, style?: Partial<Record<keyof CSSStyleProperties, any>>}>
    readonly node?: HTMLElement | SVGElement
    [x: string]: any
}

const DepObject = {
    notifyDependents(node: Node, data: any) {
        UiDependencyMap.get(node)?.forEach(o => {
            o.fn.call(node, data)
        })
    },
    define(node: Node) {
        UiDependencyMap.set(node, [])
    },
    has(node: Node) {
        return UiDependencyMap.has(node)
    },
    get(node: Node) {
        return UiDependencyMap.get(node)
    },
    add(target: Node, o: {node: Node, fn: (data: any) => any}) {
        this.get(target)?.push(o)
    },
    remove(node: Node) {
        UiDependencyMap.delete(node)
    }
}

const META = Symbol('NodeMeta'), RUNE = Symbol('Rune')

export async function NodeMetaDataInit() {
    Object.defineProperty(Node.prototype, '$', {
        get() {
            if (!this[META]) {
                const o = nm.apply(this, this)
                this[META] = o // @ts-expect-error
                o.node = this
            }
            return this[META];
        },
        configurable: true,
        enumerable: false
    })
    Object.defineProperty(Node.prototype, 'rune', {
        get() {
            if (!this[RUNE]) this[RUNE] = {id: '', isRuneRoot: false}
            return this[RUNE]
        },
        configurable: true,
        enumerable: false
    })
    Object.defineProperty(Node.prototype, 'jsx', {
        get() {
            const n: HTMLElement = typeof this === 'function' ? this.call(this) : this
            return (o: Fiber) => {
                concat(n, o)
                return n
            }
        },
        configurable: false,
        enumerable: false
    })
    Object.defineProperty(window, 'jsx', {
        get() {
            return jsx
        },
        configurable: false,
        enumerable: false,
    })
    Object.defineProperty(window, 'getNodeByUIKey', {
        get() {
            return (s: string) => {
                return NodeKeys.get(s)
            }
        },
        configurable: false,
        enumerable: false
    })
}

function nm(o: HTMLElement): NodeMetaData {
    const SRC = Symbol('src'), O = Symbol('anims'), c: NodeMetaData = {
        ID: ranstring(5, 1),
        tag: 'node',
        node: o,
        prop: {},
        ofn: null,
        onevent: new Map(),
        prevstate: null,
        currentstate: null,
        pendingStates: new Map(),
        emittedData: null,
        receivedData: null,
        mappedData: new Map(),
        get module() {
            return ui.getModule(c.node)
        },
        motion: {
            state: 'null',
            current: null,
            defs: new Map(),
            pending: {
                p: new Map(),
                a: new Map()
            },
            buffer: {},
            define(key, frames) {
                if (!this[O]) this[O] = new Map<string, MotionFrame[]>()
                if (!this[O].has(key)) this[O].set(key, frames)
                return (o: UiMotionOptions) => this.animate(key, o)
            },
            undef(key) {
                this[O]?.delete(key)
            },
            onanime(ev, key, opts = {target: null, options: undefined}) {
                const n = opts.target ? opts.target.$.motion : c.motion
                c.on(ev, () => n.animate(key, opts.options))
            },
            animate(key, opts = undefined) {
                const b = c.belongsTo;
                if (!b) {
                    this.pending.a.set(key, opts)
                    return;
                }
                const a = b.GlobalMotion.animate(c.node, this[O]?.get(key) ?? [], opts)
                if (a) this.defs.set(key, a)
                return a
            },
            play(m, o) {
                const b = c.belongsTo
                if (!b) {
                    this.pending.p.set(m, o)
                    return;
                }
                b.GlobalMotion.play(c.node, m, o)
            },
            reverseThenPlay(key, o) {
                const a = this[O]?.get(key), b: MotionFrame[] = [], r = `${key}:rev`
                if (a) {
                    if (!this[O]?.has(r)) {
                        for (let i = a.length - 1; i <= a.length -1; i--) {
                            let c = a[i]
                            if (c !== undefined) b.push(c)
                        }
                        this.define(r, b)
                    }
                    if (!this.defs.has(r)) {
                        const k = this.animate(r)
                        if (k) this.play(k, o)
                    }
                    else this.play(r, o)
                }
            },
            stagger(nodes, key, delay) {
                const b = c.belongsTo, ns = typeof nodes === 'string' ? Array.from((c.node as Element).querySelectorAll(nodes)) : nodes
                if (!b) return;
                b.GlobalMotion.stagger(ns, key, delay)
            },
            linear(anims) {
                const r: Animation[] = [], b = c.belongsTo
                anims.forEach(a => {
                    const o = typeof a === 'string' ? this.defs.get(a) : a
                    if (o) r.push(o)
                })
                b ? b.GlobalMotion.linear(r) : r.forEach(a => this.pending.p.set(a, {type: 'linear'}))
            }
        },
        cacheapi: {
            get onChangeData() {
                return c[SRC]?.dfn ?? null
            },
            set onChangeData(fn: Handler | null) {
                if (c[SRC]) c[SRC].dfn = fn
            },
            resolveData(key, data) {
                if (this.dep[key]) {
                    this.dep[key].call(data, key, data)
                    this.onChangeData?.call(data, key, data)
                }
            },
            defineBehavior(key, fn) {
                this.dep[key] = fn
                const o = storageapi.dep[key]
                if (o) o.push(c.ID)
                else storageapi.dep[key] = [c.ID]
            },
            dep: {}
        },
        get mounted() {
            return (this.node.isConnected && this.node.parentNode && this.node.$.belongsTo) ? true : false
        },
        set belongsTo(o: DOMInterface | null) { // @ts-expect-error
            if (!this[SRC].dom || this[SRC].dom === null) { this[SRC].dom = o
                for (const [k, v] of this.pendingStates.entries()) {
                    v.type === 'static' ? this.defineState(k, v.fn) : this.defineComputedState(k, v.fn)
                }
                this.pendingStates.clear()
            }
            else {
                if (o !== null && this.mounted === !1) throw new DOMInterfaceError(`Node ${this.node} already belongs to a Rune instance and cannot be reset`) // @ts-expect-error
                else if (o === null) this[SRC].dom = null
            }
        },
        get belongsTo() {
            return (this[SRC] ?? null)?.dom ?? null
        },
        set onStateChange(fn: Handler | null) {
            if (this[SRC]) this[SRC].ofn = fn as Handler
        },
        get onStateChange() {
            return this[SRC]?.ofn ?? null
        },
        createTooltip(props: Partial<Props> = {}) {
            const o = this.belongsTo?.Tippy?.createTooltip(this.node as HTMLElement, props)
            this.on('mouseenter', () => o?.show()), this.on('mouseleave', () => o?.hide())
        },
        map(data, ...fns) {
            this.belongsTo?.nodeMsg.subscribe(this.node, data, ...fns)
        },
        unmap(data, fn: Handler | null = null) {
            this.belongsTo?.nodeMsg.unsubscribe(this.node, data, fn)
        },
        emit(data, to, ...args: any[]) {
            this.belongsTo?.nodeMsg.resolve(this.node, to, data, ...args)
        },
        attrs(o) {
            for (const [k, v] of Object.entries(o)) (this.node as Element)?.setAttribute(k, v)
        },
        find(n: string) {
            return (this.node as Element).querySelector(n)
        },
        findAll(n: string) {
            return Array.from((this.node as Element).querySelectorAll(n))
        },
        dependsOn(sourceNode, fn) {
            if (!DepObject.has(sourceNode)) DepObject.define(sourceNode)
            DepObject.add(sourceNode, {node: this.node, fn: fn})
        },
        on(ev: keyof GlobalEvents, ...calls: ((ev?: Event) => any)[]) {
            if (this.belongsTo) this.belongsTo.GlobalEvents.onEvent(ev, this.node, ...calls)
            else this.onevent.has(ev) ? this.onevent.get(ev)?.push(...calls) : this.onevent.set(ev, [...calls])
        },
        off(ev: keyof GlobalEvents | null = null) {
            this.belongsTo?.GlobalEvents.unEvent(this.node, ev)
        },
        keycall(keys: string[], fn: Handler) {
            this.belongsTo?.GlobalEvents.keyEvent(this.node, keys, fn)
        },
        unbindkeys() {
            this.belongsTo?.GlobalEvents.unKey(this.node)
        },
        defineState(state: string, call: Handler = () => {}) {
            const b = this.belongsTo, a = this.pendingStates, v = a.get(state)
            if (b) {
                if (v && v.type === 'static') b.GlobalStates.defineState(this.node, state, () => {v.fn.apply(this.node), call.apply(this.node)}), a.delete(state)
                else b.GlobalStates.defineState(this.node, state, call)
            }
            else a.set(state, {type: 'static', fn: call})
            return (state: string, call: Handler = () => {}) => this.defineState.call(this.node, state, call)
        },
        defineComputedState(state: string, call: Handler = () => {}) {
            const b = this.belongsTo, a = this.pendingStates, v = a.get(state)
            if (b) {
                if (v && v.type === 'computed') b.GlobalStates.defineCompute(this.node, state, () => {v.fn.apply(this.node), call.apply(this.node)}), a.delete(state)
                else b.GlobalStates.defineCompute(this.node, state, call)
            }
            else a.set(state, {type: 'computed', fn: call})
            return (state: string, call: Handler = () => {}) => this.defineComputedState.call(this.node, state, call)
        },
        setState(state: string, opts = {schedule: false, attr: false}) {
            if (this.belongsTo) {
                this.prevstate = this.node.$.currentstate
                this.belongsTo.GlobalStates.setState(this.node, state, opts)
                this.ofn?.call(this.node)
            }
            else this.pendingStates.set(state, state)
        },
        hasDefinedState(s) {
            return this.belongsTo?.GlobalStates.hasState(this.node, s) as boolean
        },
    }
    c[SRC] = {dom: null, ofn: null, dfn: null}
    return c
}

const SVG_NAMESPACE = `http://www.w3.org/2000/svg`;
const SVG_TAGS = new Set(["svg", "g", "rect", "path", "circle", "line", "polyline", "polygon", "ellipse", "text", "defs", "use", "mask", "clipPath", "linearGradient", "radialGradient", "stop"]);

var jsx = <K extends HTMLTagName>(n: K, o: Fiber): UiElementInterfaceMap[K] => {
    const node = SVG_TAGS.has(n) ? document.createElementNS(SVG_NAMESPACE, n) : document.createElement(n); concat(node, o)
    return node as UiElementInterfaceMap[K]
}

function concat(n: HTMLElement | SVGElement, o: Fiber) {
    const p = new Set(['tag', 'type', 'uikey', 'node'])
    Object.defineProperty(o, 'node', {get() {return n}, configurable: false, enumerable: false})
    for (const [k, v] of Object.entries(o)) {
        if (k === 'append') {
            v.forEach((a: Node | string | nodefn<Node>) => {
                typeof a === 'function' ? n.appendChild(a((n as HTMLElement))) : n.append(a)
            })
            continue;
        }
        if (k.startsWith('on')) { // @ts-expect-error
            n.$.on(k.slice(2), (e) => v.call(n, n, e))
            continue;
        }
        if (k === 'uikey') {
            if (!NodeKeys.has(v)) n.$.uikey = v, NodeKeys.set(v, n), n.setAttribute('node-key', v)
            else throw new Error(`An existing node already has the uikey ${v}`)
            continue;
        }
        if (k === 'type') {
            n.$.tag = v as NodeMetaTag
            continue;
        }
        if (k === 'states') {
            for (const [k, fn] of Object.entries(v)) n.$.defineState(k, () => (fn as Handler).call(n, n))
            continue;
        }
        if (k === 'anims') {
            const o: [string, {keys: MotionFrame[], upon?: Node | nodefn<Node>, opts?: UiMotionOptions, style?: Record<keyof CSSStyleProperties, any>}][] = Object.entries(v)
            for (const [k, r] of o) { // @ts-expect-error
                (r.upon ? (typeof r.upon === 'function' ? r.upon(n) : r.upon) : n).$.motion.define(k, r.keys)(r.opts)
            }
            continue;
        }
        if (k === 'innerHTML') {
            n.innerHTML = v
            continue;
        }
        if (k === 'style') {
            for (const [k, a] of Object.entries(v)) { // @ts-expect-error
                n.style[k] = a
            }
            continue;
        }
        if (k.startsWith('$')) {
            let s = k.replace('$', ''), j = o[k]
            Object.defineProperty(n.$.prop, s, {
                get() {
                    return j
                },
                set(v) {
                    j = v, DepObject.notifyDependents(n, v)
                },
                configurable: true, enumerable: true
            })
            continue;
        }
        if (k === 'node') continue;
        if (casiveAttrs.has(k)) {
            n.setAttribute(k, v)
            continue;
        }
        else if (!p.has(k)) {
            if (typeof v !== 'boolean') n.setAttribute(toKebab(k), v)
            else if (v) n.setAttribute(toKebab(k), '')
                else n.removeAttribute(k)
            continue;
        }
    }
}

class UINode {

    readonly node: HTMLElement
    meta: NodeMeta
    constructor(o: Fiber) {
        this.node = document.createElement(o.tag)
        this.node.$.tag = o.type ?? 'node' // @ts-expect-error
        this.node.$.uinode = this
        this.meta = {
            onEventMap: new Map(),
            unEventSet: new Set(),
            backStates: new Map(),
            set belongsTo(o: DOMInterface) {
                if (!this.This.node.$.belongsTo) this.This.node.$.belongsTo = o
                else throw new DOMInterfaceError(`UINode ${this.This.node} already belongs to a Rune instance and cannot be reset`)
            },
            get belongsTo() {
                const o = this.This.node.$.belongsTo
                if (o) return o
                else throw new DOMInterfaceError(`UINode ${this.This.node} belongs to no Rune instance`)
            },
            This: this
        }
        this.node.rune = {
            id: '',
            isRuneRoot: false
        }
        concat(this.node, o)
        if (o.uikey) this.UIKey = o.uikey
    }

    get key() {
        return this.node.$.uikey
    }

    set UIKey(s: string) {
        if (!NodeKeys.has(s)) this.node.$.uikey = s, NodeKeys.set(s, this.node)
        else throw new Error(`An existing node already have the uikey ${s}`)
    }

    get parent() {
        return this.node.parentNode
    }

    get childNodes() {
        return Array.from(this.node.childNodes)
    }

    get mounted() {
        return this.node.isConnected
    }

    #p: {
        curr?: string
        prev?: string
        ofn?: Handler
    } = {}

    get currentstate() {
        return this.#p.curr
    }

    get prevstate() {
        return this.#p.prev
    }

    attrs(o: Record<string, string>) {
        for (const [k, v] of Object.entries(o)) this.node.setAttribute(toKebab(k), String(v))
        return this
    }

    style(o: Record<string, any>) {
        for (const [k, v] of Object.entries(o)) Object.assign(this.node.style, {[toKebab(k)]: v})
        return this
    }

    findAll(n: string) {
        return Array.from(this.node.querySelectorAll(n))
    }

    find(n: string) {
        return this.node.querySelector(n) as HTMLElement
    }

    unmount() {
        if (this.mounted) this.node.parentElement?.removeChild(this.node)
    }

    on(ev: keyof GlobalEvents, ...calls: ((ev?: Event) => void)[]) {
        const o = this.meta
        if (o.belongsTo) o.belongsTo.GlobalEvents.onEvent(ev, this.node, ...calls)
        else o.onEventMap.set(ev, calls)
    }

    delegate(target: Node | string, ev: keyof GlobalEvents, ...calls: ((ev?: Event) => void)[]) {
        const n = (target instanceof Node && this.node.contains(target)) ? target : this.find(target as string)
        if (n) this.meta.belongsTo?.GlobalEvents.onEvent(ev, n, ...calls)
    }

    off(ev: keyof GlobalEvents | null = null) {
        const o = this.meta
        if (o.belongsTo) o.belongsTo.GlobalEvents.unEvent(this.node, ev)
        else if (ev) o.unEventSet.add(ev)
    }

    keycall(keys: string[], fn: (ev: Event) => void) {
        this.meta.belongsTo?.GlobalEvents.keyEvent(this.node, keys, fn)
    }

    unbindKeys() {
        this.meta.belongsTo?.GlobalEvents.unKey(this.node)
    }

    defineState(state: string, call: Handler = () => {}) {
        const o = this.meta.belongsTo, a = this.meta.backStates, v = a.get(state)
        if (o) {
            if (v && v.type === 'static') o.GlobalStates.defineState(this.node, state, () => {v.fn.apply(this), call.apply(this)}), a.delete(state)
            else o.GlobalStates.defineState(this.node, state, call)
        }
        else a.set(state, {type: 'static', fn: call})
        return (state: string, call: Handler = () => {}) => this.defineState.call(this, state, call)
    }

    defineComputedState(state: string, call: Handler = () => {}) {
        const o = this.meta.belongsTo, a = this.meta.backStates, v = a.get(state)
        if (o) {
            if (v && v.type === 'computed') o.GlobalStates.defineCompute(this.node, state, () => {v.fn.apply(this), call.apply(this)}), a.delete(state)
            else o.GlobalStates.defineCompute(this.node, state, call)
        }
        else a.set(state, {type: 'computed', fn: call})
        return this.defineComputedState
    }

    setState(state: string, opts = {schedule: false}) {
        const o = this.meta
        this.#p.prev = this.node.getAttribute('data-state') ?? ''
        if (o.belongsTo) {
            o.belongsTo.GlobalStates.setState(this.node, state, opts)
            this.#p.curr = state
            this.#p.ofn?.call(this)
        }
        else StatesMap.set(this.node, state)
    }

    hasDefinedState(state: string) {
        return this.meta.belongsTo?.GlobalStates.hasState(this.node, state)
    }

    onStateChange(fn: Handler) {
        this.#p.ofn = fn
    }
}

const casiveAttrs = new Set(['viewBox'])

export type U = UINode; export type F = Fiber; export {jsx}