// Local-only README preparation, once a public repo name is known.
import {readFileSync,writeFileSync} from 'node:fs'
const repo=process.argv[2]
if (!/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(repo||'')) throw Error('Expected owner/repo')
const slug='u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b'
const page='https://make.fun/bounty/'+slug
const base='https://make.fun/badge/'+slug
const readme=new URL('../README.md',import.meta.url)
const block=['<!-- badges -->',
  '[![make.fun]('+base+'.svg)]('+page+')',
  '[![rank]('+base+'/'+repo+'/rank.svg)]('+page+'/leaderboard)',
  '[![reward]('+base+'/'+repo+'/reward.svg)]('+page+')',
  '<!-- /badges -->'].join('\n')
const src=readFileSync(readme,'utf8')
if(!src.includes('<!-- badges -->'))throw Error('Badge block missing')
writeFileSync(readme,src.replace(/<!-- badges -->[\s\S]*?<!-- \/badges -->/,block))
