import { defineConfig, registerPluginConfig } from '@dsh-plugin/dsh-config-api/host';

export const name = '@dsh-plugin/dsh-workspace-group';
export const inject: readonly string[] = [];

interface HostContext {
  baseUrl?: string;
  get(key: string): unknown;
  effect(fn: () => (() => void) | void, name?: string): unknown;
  inject?(deps: readonly string[], callback: (ctx: HostContext) => void): void;
}

/** 通过 @dsh-plugin/dsh-config-api 管理当前配置档案的分区数据、鉴权和修订号。 */
export async function apply(ctx: HostContext): Promise<void> {
  const injectFn = ctx.inject;
  const configCtx: Parameters<typeof registerPluginConfig>[0] = {
    ...(ctx.baseUrl === undefined ? {} : { baseUrl: ctx.baseUrl }),
    get: key => ctx.get(key),
    ...(typeof injectFn === 'function'
      ? {
          inject: (names, cb) => injectFn.call(ctx, names, scope => cb({
            ...(scope.baseUrl === undefined ? {} : { baseUrl: scope.baseUrl }),
            get: key => scope.get(key),
            effect: fn => scope.effect(() => fn() ?? (() => {})),
          })),
        }
      : {}),
    effect: fn => ctx.effect(() => fn() ?? (() => {})),
  };
  await registerPluginConfig(configCtx, defineConfig({
    id: 'dsh-workspace-group', packageName: name, title: '工作区分区',
    description: '在侧边栏点击“新建分区”，或通过工作区右键菜单管理归属。删除分区后，工作区会返回“项目”。',
    fields: [
      {
        type: 'array', key: 'groups', label: '分区', hidden: true, default: [],
        item: { type: 'object', label: '分区', fields: [
          { type: 'text', key: 'id', label: 'ID', required: true },
          { type: 'text', key: 'title', label: '名称', required: true, min: 1, max: 60 },
          { type: 'boolean', key: 'collapsed', label: '折叠', default: false },
        ] },
      },
      {
        type: 'array', key: 'assignments', label: '工作区归属', hidden: true, default: [],
        item: { type: 'object', label: '归属', fields: [
          { type: 'text', key: 'workspaceId', label: '工作区 ID', required: true },
          { type: 'text', key: 'groupId', label: '分区 ID', required: true },
        ] },
      },
      { type: 'boolean', key: 'defaultCollapsed', label: '折叠默认分区', hidden: true, default: false },
    ],
  }), { moduleUrl: import.meta.url });
}
