"""
================================================================================
PARALLEL & DISTRIBUTED SYSTEMS (PDS) LAB PROJECT - TOPIC 5
Master Pipeline Orchestrator: run_all.py
================================================================================
Runs the entire 4-stage pipeline sequentially from end to end:
  Stage 0: 0_preprocess.py
  Stage 1: 1_sequential_baseline.py
  Stage 2: 2_spark_analysis.py
  Stage 3: 3_multithread_analysis.py
================================================================================
"""

import subprocess
import sys
import time


def run_pipeline():
    print("#" * 80)
    print("STARTING FULL PDS PIPELINE BENCHMARK")
    print("#" * 80 + "\n")

    stages = [
        ("0_preprocess.py", "Stage 0: Data Ingestion & Preprocessing"),
        ("1_sequential_baseline.py", "Stage 1: Sequential Baseline (Pandas)"),
        ("2_spark_analysis.py", "Stage 2: Distributed Processing (Apache Spark local[4])"),
        ("3_multithread_analysis.py", "Stage 3: Multithreaded Post-Analysis (ThreadPoolExecutor)")
    ]

    total_start = time.perf_counter()

    for script_name, description in stages:
        print("\n" + ">" * 80)
        print(f"RUNNING {script_name} - {description}")
        print(">" * 80 + "\n")

        stage_start = time.perf_counter()
        result = subprocess.run([sys.executable, script_name])
        stage_end = time.perf_counter()

        if result.returncode != 0:
            print(f"[!] ERROR: {script_name} failed with exit code {result.returncode}. Aborting.")
            sys.exit(result.returncode)

        print(f"[OK] Completed {script_name} in {stage_end - stage_start:.2f} seconds.")

    total_elapsed = time.perf_counter() - total_start
    print("\n" + "#" * 80)
    print(f"ALL PIPELINE STAGES COMPLETED SUCCESSFULLY IN {total_elapsed:.2f} SECONDS")
    print("#" * 80 + "\n")


if __name__ == "__main__":
    run_pipeline()
