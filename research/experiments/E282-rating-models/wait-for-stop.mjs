import {setTimeout as delay} from 'node:timers/promises';
import {acquire} from './runner.mjs';
import {root} from './evidence.mjs';
import {read} from '../E281-paired-accuracy/panel.mjs';
import {existsSync} from 'node:fs';

console.log('Waiting for current searches and writes to finish...');
for(;;){
  try{
    const lock=await acquire();
    try{
      const file=root+'/status.json';
      if(existsSync(file)&&!['complete','paused'].includes((await read(file)).phase))
        throw Error('No controller detected, but last state was not a clean stop.');
      console.log('Research is stopped. You can shut down now.');
    }finally{lock.close()}
    break;
  }catch(e){if(e.code!=='EADDRINUSE')throw e}
  await delay(1000);
}
