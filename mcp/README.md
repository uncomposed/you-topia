# YOU-topia for AI agents

An MCP server that lets someone's own AI agent read the collection, interview them, check the result and hand back a link that opens it on the site.

It keeps nothing and writes nothing. A draft lives in the conversation, and the finished utopia travels inside the link.

## On your own computer

```
pip install -r requirements.txt -r mcp/requirements.txt
python mcp/server.py
```

For an agent that reads a JSON config, use full paths:

```json
{"mcpServers": {"you-topia": {"command": "python", "args": ["/path/to/you-topia/mcp/server.py"]}}}
```

## For other people's agents

`python mcp/server.py --http --port 8000` serves it at `/mcp`. This mode has not been tested. It needs a host with HTTPS in front of it, and has no login or rate limit of its own, so put a limit in front of it too. GitHub Pages cannot run it.

Set `YOUTOPIA_SITE` to the address of the site. Until the site is published, the links it makes do not open.

## Tools

| Tool | What it does |
|---|---|
| `list_utopias`, `get_utopia` | Read the collection |
| `get_interview` | The questions to ask, and the format to write |
| `fork_utopia` | Copy one as the start of someone's own version |
| `validate_utopia` | List what is wrong with a draft |
| `compare_utopias` | Two collected utopias, question by question |
| `open_link` | A link that opens a finished utopia on the site |
