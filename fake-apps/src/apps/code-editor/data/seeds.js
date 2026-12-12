export const codeSeeds = [
  {
    id: 'seed-python-cli',
    language: 'python',
    title: 'Python CLI Draft',
    content: `import sys

def main():
    print("Python CLI started")
    args = {"action": "process", "value": 42}
    print(f"Args: {args}")
    result = args["value"] * 2
    print(f"Result: {result}")
    try:
        raise ValueError("Demo error")
    except ValueError as e:
        print(f"Error caught: {e}")
    print("Done!")

if __name__ == "__main__":
    main()`,
  },
  {
    id: 'seed-go-worker',
    language: 'go',
    title: 'Go Worker Draft',
    content: `package main

import (
	"fmt"
	"sync"
	"time"
)

func main() {
	fmt.Println("Go Worker Pool Demo")

	jobs := []int{1, 2, 3, 4, 5}
	resultChan := make(chan int, len(jobs))
	var wg sync.WaitGroup

	for _, job := range jobs {
		wg.Add(1)
		go func(id int) {
			defer wg.Done()
			time.Sleep(100 * time.Millisecond)
			resultChan <- id * 10
			fmt.Printf("Job %d completed\\n", id)
		}(job)
	}

	go func() {
		wg.Wait()
		close(resultChan)
	}()

	for result := range resultChan {
		fmt.Printf("Result: %d\\n", result)
	}
	fmt.Println("All jobs done!")
}`,
  },
  {
    id: 'seed-java-service',
    language: 'java',
    title: 'Java Service Draft',
    content: `public class DemoService {
    public static void main(String[] args) {
        System.out.println("Java Service Demo");
        int[] data = {3, 1, 4, 1, 5, 9, 2, 6};
        int sum = 0;
        for (int n : data) {
            sum += n;
        }
        System.out.println("Sum: " + sum);
        System.out.println("Average: " + (double) sum / data.length);
        try {
            throw new RuntimeException("Demo error");
        } catch (RuntimeException e) {
            System.out.println("Error caught: " + e.getMessage());
        }
        System.out.println("Service done!");
    }
}`,
  },
  {
    id: 'seed-c-algo',
    language: 'c',
    title: 'C Algorithm Draft',
    content: `#include <stdio.h>

int findMax(int arr[], int n) {
    int max = arr[0];
    for (int i = 1; i < n; i++) {
        if (arr[i] > max) max = arr[i];
    }
    return max;
}

int main() {
    int data[] = {3, 1, 4, 1, 5, 9, 2, 6};
    int n = sizeof(data) / sizeof(data[0]);
    printf("C Algorithm Demo\\n");
    printf("Array size: %d\\n", n);
    int max = findMax(data, n);
    printf("Max value: %d\\n", max);
    if (n == 0) {
        printf("Error: empty array\\n");
        return 1;
    }
    printf("Done!\\n");
    return 0;
}`,
  },
]
