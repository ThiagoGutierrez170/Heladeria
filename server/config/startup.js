import { readEnvironment } from './environment.js';

export async function start(env, { setServers, connect, initAdmin, listen }) {
    const { port, origins, mongo, dnsServers } = readEnvironment(env);
    if (dnsServers.length) setServers(dnsServers);
    await connect(mongo);
    await initAdmin();
    await listen(port, origins);
}
