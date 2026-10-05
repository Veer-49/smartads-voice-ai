declare function defineEventHandler<T = any>(handler: (event: T) => any): any;
declare function readBody(event: any): Promise<any>;
declare function getRouterParam(event: any, key: string): string | undefined;
