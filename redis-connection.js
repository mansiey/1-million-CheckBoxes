import Redis from 'ioredis';

function createRedisConnection() {
    return new Redis({
        host: 'localhost',
        port: 6379
    })
}

//redis connection for reads and writes -> so, new servers will have the stateof old one
export const redid = createRedisConnection();

export const publisher = createRedisConnection();
export const subscriber = createRedisConnection();




//violating DRY principle

// //connection1
// const publisher = new Redis({
//     host: 'localhost',
//     port: 6379,
// });


// //connection2
// const subscriber = new Redis({
//     host: 'localhost',
//     port: 6379,
// });