/**
 * Instance by DrewIt
 */

import {stylesheet} from '@assets/stylesheet'

declare global {
    interface UiModule {
        root: UiComponent
        type: TypeOfModule
        readonly nodes: UiComponent[]
        readonly imports: string[]
        readonly name: keyof UiModulesInterfaceMap
        onImport: Handler | null
        /**Returns true if root node is still mounted. */
        readonly mounted: boolean
        /**Unmounts all the UiComponents for this UiModule. */
        unMount(): void
        channel: UiModuleCommunicationChannel
    }
    interface UiModulesInterfaceMap {
        "sidebar": UiModule
        "issues": UiConstructiveModule
        "projects": UiConstructiveModule
        "mainLayoutConstructive": UiModule
    }
    interface UiConstructiveModule extends UiModule {
        sui?: HTMLDivElement
        opensui?: () => void
    }
}

interface UiModuleCommunicationChannel {
    mappedData: Map<any, Handler<any>[]>
    receivedData: any
    emittedData: any
    emit(receiver: keyof UiModulesInterfaceMap, data: any, ...args: any[]): void
    map(data: any, ...hs: Handler[]): void
    unmap(data: any, fn?: Handler | null): void
}

const NodeModuleMap = new WeakMap<Node, UiModule>()

// @ts-expect-error
const modules: UiModulesInterfaceMap = {}

const Imports = {
}

class UiComponent {

    constructor(n: () => HTMLElement) {
        this.#fn = n
    }

    get node() {
        if (!this.n) this.n = this.#fn()
        return this.n
    }

    readonly module: UiModule | null = null

    deps: string[] = []

    mount(n: HTMLElement) {
        if (this.module) {
            this.deps.forEach(async d => await ui.require(`${this.module?.name as keyof UiModulesInterfaceMap}:${d}`))
            n.append(this.node)
        }
        this.o.mount?.()
    }

    unmount() {
        const n = this.node.parentElement
        if (n) n.removeChild(this.node)
        this.o.unmount?.()
    }

    get mounted() {
        return this.node.$.mounted
    }

    o: {mount: Handler | undefined, unmount: Handler | undefined} = {mount: undefined, unmount: undefined}

    // @ts-expect-error
    private n: HTMLElement
    #fn: () => HTMLElement
}

interface ModuleDefinitionObject {
    root: HTMLElement
    type?: TypeOfModule
    imports?: string[]
    nodes?: UiComponent[]
    onMount?: Handler
    onUnmount?: Handler
    onImport?: Handler
}

interface UiComponentDefinitionObject {
    root: HTMLElement
    module?: keyof UiModulesInterfaceMap
    deps?: string[]
    onmount?: Handler
    unmount?: Handler
}

type TypeOfModule = 'default' | 'constructed' | 'static'

class UiModule {

    root: UiComponent
    nodes: UiComponent[]
    constructor(name: keyof UiModulesInterfaceMap, root: UiComponent, ...comps: UiComponent[]) {
        this.n = name
        this.root = root
        this.nodes = [this.root, ...comps]
        this.nodes.forEach(n => NodeModuleMap.set(n.node, this))
    }

    private n: keyof UiModulesInterfaceMap
    private k: TypeOfModule = 'default'

    get name() {
        return this.n
    }

    get mounted() {
        return this.root.node.$.mounted
    }

    set type(v: TypeOfModule) {
        this.k = v
    }

    get type() {
        return this.k
    }

    unMount() {
        this.nodes.forEach(n => n.unmount())
    }

    readonly imports: string[] = []

    onImport: ((u: UiComponent) => any) | null = null

    channel: UiModuleCommunicationChannel = {
        mappedData: new Map(),
        receivedData: null, emittedData: null,
        emit: (r, d, ...args) => {
            ui.channel.resolve(this.name, r, d, ...args)
        },
        map: (d, ...hs) => {
            ui.channel.subscribe(this.name, d, ...hs)
        },
        unmap: (d, fn) => {
            ui.channel.unsubscribe(this.name, d, fn)
        }
    }
}

class UiConstructor {

    static define<K extends keyof UiModulesInterfaceMap>(name: K, props: ModuleDefinitionObject): UiModulesInterfaceMap[K] { // @ts-expect-error
        const u = this.expose({root: props.root, name: `${name}:root`, module: name}), o: UiModulesInterfaceMap[K] = new UiModule(name, u)
        o.onImport = props.onImport ?? null
        o.root.o = {mount: props.onMount, unmount: props.onUnmount}
        o.type = props.type ?? 'default'
        this.modules[name] = o, o.imports.push(...props.imports ?? [])
        return o
    }

    static expose(props: UiComponentDefinitionObject) {
        const o = new UiComponent(() => props.root);
        o.o.mount = props.onmount, o.o.unmount = props.unmount // @ts-expect-error
        if (props.module) o.module = this.modules[props.module]
        o.deps = props.deps ?? []
        return o
    }

    static async require<K extends keyof UiModulesInterfaceMap, L extends string>(key: K | `${K}:${L}`): Promise<UiModulesInterfaceMap[K] | UiComponent | stylesheet | undefined> {
        if (key.match(/^[a-z][a-z0-9_-]*:[a-z][a-z0-9_-]*$/i)) {
            const s = key.split(':'), a: {uicomp?: UiComponent, sheet?: stylesheet} = await import(`./${s[0]}/${s[1]}`)
            return a.uicomp ? a.uicomp : a.sheet ? a.sheet : undefined
        }
        else {
            if (this.modules[key as keyof UiModulesInterfaceMap]) return this.modules[key as keyof UiModulesInterfaceMap]
            else {
                // @ts-expect-error
                const a: {module: UiModule} = await Imports[key]()
                a.module.onImport?.call(a.module, a.module.root), a.module.imports.forEach(async i => {
                    const o = await this.require(`${key}:${i}`);
                    o instanceof stylesheet ? o.mount() : null
                })
                return a.module
            }
        }
    }

    static readonly modules: UiModulesInterfaceMap = modules

    static defineProperty<K extends keyof UiModulesInterfaceMap>(key: K | UiModule, property: string, obj: any): returnedCall {
        const u = key instanceof UiModule ? key : this.modules[key]
        if (u) {
            if (u[property as keyof UiModule] === undefined) {
                Object.defineProperty(u, property, {
                    value: obj,
                    enumerable: false,
                    configurable: false
                })
            }
            else throw new Error(`Cannot overwrite already defined property of UiModule ${u.name}`)
        }
        return (prop: string, value: any) => this.defineProperty(key, prop, value) as returnedCall
    }

    static readonly NodeModuleMap = NodeModuleMap

    static async load(u: UiModule | keyof UiModulesInterfaceMap, opts: UiLoadingOptions = {}) {
        const o = typeof u === 'string' ? this.modules[u] : u
        if (opts.dom) {
            if (o.type === 'static') opts.dom.append(o.root.node)
            else {
                if (opts.parent) opts.dom.append(typeof opts.parent === 'string' ? getNodeByUIKey(opts.parent) : opts.parent)
            }
        }
    }

    static async unmount(u: UiModule | keyof UiModulesInterfaceMap, callback: Handler = () => {}) {
        const o = this.modules.mainLayoutConstructive, n = u instanceof UiModule ? u : this.modules[u]
    }

    static getModule(n: Node) {
        return NodeModuleMap.get(n)
    }

    static channel = {
        subscribe: (module: keyof UiModulesInterfaceMap, key: any, ...fn: Handler[]) => {
            const o = this.modules[module], m = o.channel.mappedData
            if (m.has(key)) m.get(key)?.push(...fn)
            else m.set(key, fn)
        },
        unsubscribe: (module: keyof UiModulesInterfaceMap, key: any, fn: Handler | null = null) => {
            const o = this.modules[module], m = o.channel.mappedData, v = m.get(key)
            if (v)
                if (fn) m.set(key, v.filter(h => h !== fn))
                else m.delete(key)
        },
        resolve: (sender: keyof UiModulesInterfaceMap, receiver: keyof UiModulesInterfaceMap, data: any, ...args: any[]) => {
            const a = this.modules[sender].channel, b = this.modules[receiver].channel, v = b.mappedData.get(data)
            if (v) for (const fn of v) fn.apply(receiver, args)
            a.emittedData = b.receivedData = data
        }
    }

    static UiModule = UiModule
}

interface UiLoadingOptions {
    dom?: DOMInterface
    parent?: Node | string
}

interface UiModuleCommunicationInterface {
    subscribe: (module: keyof UiModulesInterfaceMap, key: any, ...fn: Handler[]) => void
    unsubscribe: (module: keyof UiModulesInterfaceMap, key: any, fn?: Handler | null) => void
    resolve: (sender: keyof UiModulesInterfaceMap, receiver: keyof UiModulesInterfaceMap, data: any, ...args: any[]) => void
}

export const ui: UiConstructor = UiConstructor

interface UiConstructor {
    new(): UiConstructor
    require<K extends keyof UiModulesInterfaceMap>(key: K): Promise<UiModulesInterfaceMap[K]>
    require<K extends keyof UiModulesInterfaceMap, L extends string>(key: `${K}:${L}`): Promise<UiComponent | stylesheet | undefined>
    defineProperty<K extends keyof UiModulesInterfaceMap>(key: K | UiModule, property: string, value: any): ((prop: string, value: any) => returnedCall)
    define<K extends keyof UiModulesInterfaceMap>(name: K, props: ModuleDefinitionObject): UiModulesInterfaceMap[K]
    expose(props: UiComponentDefinitionObject): UiComponent
    load(u: UiModule | keyof UiModulesInterfaceMap, opts?: UiLoadingOptions): Promise<void>
    getModule(n: Node): UiModule | undefined
    readonly NodeModuleMap: WeakMap<Node, UiModule>
    readonly modules: UiModulesInterfaceMap
    channel: UiModuleCommunicationInterface
    UiModule: typeof UiModule
}

type returnedCall = (props: string, value: any) => returnedCall

export type {ModuleDefinitionObject, UiComponentDefinitionObject}