/* =====================================================
   SYNCLAB - ACTUAL C++ EVENT PARSER
   ===================================================== */

const SyncLabEvents = (() => {

    function parse(output) {

        return String(output || "")
            .split(/\r?\n/)
            .flatMap(line => {

                const match = line.match(
                    /^\s*\[\s*([\d.]+)\s*ms\]\s*\[([^\]]+)\]\s*Thread-(\d+)\s*\|\s*([A-Z_]+)\s*\|\s*(.*)$/
                );

                if (!match) {
                    return [];
                }

                const [
                    ,
                    time,
                    module,
                    thread,
                    type,
                    detail
                ] = match;

                const operation = detail.match(
                    /Item\s+(-?\d+)\s+(?:at|from)\s+slot\s+(\d+)/i
                );

                const count = detail.match(
                    /\bcount=(-?\d+)(?:\/(\d+))?/
                );

                return [{
                    time: Number(time),

                    module: module,

                    thread: Number(thread),

                    type: type,

                    detail: detail,

                    item: operation
                        ? Number(operation[1])
                        : null,

                    slot: operation
                        ? Number(operation[2])
                        : null,

                    count: count
                        ? Number(count[1])
                        : null,

                    capacity: count && count[2]
                        ? Number(count[2])
                        : null
                }];
            });
    }

    return {
        parse: parse
    };

})();

console.log("SyncLab event parser loaded.");