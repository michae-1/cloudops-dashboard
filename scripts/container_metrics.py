import json
import os
import re
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

CONTAINERS = [
    "cloudops-backend",
    "cloudops-frontend",
    "cloudops-postgres",
]

OUTPUT = Path(__file__).resolve().parent.parent / "runtime" / "containers.json"


def docker(*args):
    result = subprocess.run(
        ["docker", *args],
        capture_output=True,
        text=True,
        check=True,
        timeout=15,
    )
    return result.stdout


def parse_bytes(value):
    match = re.match(r"^\s*([\d.]+)\s*([KMGT]?i?B)\s*$", value, re.I)

    if not match:
        return None

    number = float(match.group(1))
    unit = match.group(2).upper()

    factors = {
        "B": 1,
        "KB": 1000,
        "MB": 1000**2,
        "GB": 1000**3,
        "TB": 1000**4,
        "KIB": 1024,
        "MIB": 1024**2,
        "GIB": 1024**3,
        "TIB": 1024**4,
    }

    return int(number * factors[unit])


def collect():
    stats_output = docker(
        "stats", "--no-stream", "--format", "{{json .}}"
    )

    stats = {
        item["Name"]: item
        for item in (
            json.loads(line)
            for line in stats_output.splitlines()
            if line.strip()
        )
    }

    containers = []

    for name in CONTAINERS:
        try:
            inspection = json.loads(docker("inspect", name))[0]
        except subprocess.CalledProcessError:
            containers.append({
                "name": name,
                "status": "not-found",
                "health": "unknown",
                "error": "Container does not exist",
            })
            continue

        state = inspection["State"]
        item = stats.get(name, {})

        memory_usage = None
        memory_limit = None

        memory = item.get("MemUsage", "")

        if "/" in memory:
            used, limit = memory.split("/", 1)
            memory_usage = parse_bytes(used.strip())
            memory_limit = parse_bytes(limit.strip())

        containers.append({
            "name": name,
            "image": inspection.get("Config", {}).get("Image"),
            "status": state.get("Status", "unknown"),
            "health": state.get("Health", {}).get(
                "Status", "not-configured"
            ),
            "restartCount": inspection.get("RestartCount", 0),
            "startedAt": state.get("StartedAt"),
            "cpuPercent": float(
                item["CPUPerc"].replace("%", "")
            ) if item else None,
            "memoryUsageBytes": memory_usage,
            "memoryLimitBytes": memory_limit,
            "memoryPercent": float(
                item["MemPerc"].replace("%", "")
            ) if item else None,
            "processCount": int(item["PIDs"]) if item else None,
        })

    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "collector": "cloudops-host-collector",
        "containers": containers,
    }


def write_snapshot():
    try:
        data = collect()
    except Exception as error:
        data = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "collector": "cloudops-host-collector",
            "containers": [],
            "error": str(error),
        }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)

    temporary = OUTPUT.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, indent=2))
    os.replace(temporary, OUTPUT)

    print(
        f"[{data['timestamp']}] "
        f"Collected {len(data['containers'])} containers"
    )


def main():
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--once", action="store_true")
    parser.add_argument("--interval", type=int, default=10)
    args = parser.parse_args()

    if args.once:
        write_snapshot()
        return

    print("CloudOps container metrics collector started.")

    while True:
        write_snapshot()
        time.sleep(max(5, args.interval))


if __name__ == "__main__":
    main()
